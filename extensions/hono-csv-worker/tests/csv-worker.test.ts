import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { Hono } from 'hono';
import { exportRoutes } from '../src/routes/exports/index.js';
import { CsvExports } from '../src/routes/exports/worker.js';

const worker = fileURLToPath(new URL('../src/routes/exports/worker.ts', import.meta.url));

it('recovers a lost response after an API restart and runs a separate CSV worker', async ({
  onTestFinished,
}) => {
  const cwd = mkdtempSync(join(tmpdir(), 'csv-worker-'));
  const open = () => new CsvExports(join(cwd, '.csv-exports'));
  let queue = open();
  onTestFinished(() => {
    queue.close();
    rmSync(cwd, { recursive: true, force: true });
  });
  function workNext() {
    const output = execFileSync(process.execPath, [worker, 'work-next'], {
      cwd,
      encoding: 'utf8',
      timeout: 30_000,
    });
    return JSON.parse(output);
  }
  // Fixed identities are test fixtures. The application supplies its own session lookup.
  function as(owner: string | null) {
    const app = new Hono().route(
      '/exports',
      exportRoutes(queue, () => owner),
    );
    return (url: string, method = 'GET') => app.request('/exports/' + url, { method });
  }

  const post = 'november?month=2026-11';
  assert.equal((await as(null)(post, 'POST')).status, 401);
  assert.equal((await as('alice')('bad?month=2026-13', 'POST')).status, 400);
  assert.equal((await as('alice')('bad%2Cid?month=2026-11', 'POST')).status, 400);
  assert.equal((await as('alice')('dup?month=2026-11&month=2026-12', 'POST')).status, 400);
  assert.deepEqual(workNext(), { status: 'idle' });

  const writer = new DatabaseSync(join(cwd, '.csv-exports/exports.sqlite'));
  try {
    writer.exec('BEGIN IMMEDIATE');
    const busy = await as('alice')(post, 'POST');
    assert.equal(busy.status, 503);
    assert.equal(busy.headers.get('Retry-After'), '1');
  } finally {
    writer.close();
  }
  assert.equal((await as('alice')('november')).status, 404);

  // Leave the first response body unread. The client knows only the ID it chose.
  assert.equal((await as('alice')(post, 'POST')).status, 202);
  queue.close();
  queue = open();
  const pending = { id: 'november', month: '2026-11', status: 'pending' };
  assert.deepEqual(await (await as('alice')('november')).json(), pending);
  const retry = await as('alice')(post, 'POST');
  assert.equal(retry.status, 202);
  assert.equal(retry.headers.get('Location'), '/exports/november');
  assert.deepEqual(await retry.json(), pending);
  assert.equal((await as('alice')('november/csv')).status, 202);
  assert.equal((await as('alice')('november?month=2026-12', 'POST')).status, 409);

  const receipt = workNext();
  assert.deepEqual(workNext(), { status: 'idle' });
  assert.equal(receipt.status, 'succeeded');
  assert.equal(receipt.rows, 100_000);
  assert.deepEqual(await (await as('alice')('november')).json(), receipt);
  const replay = await as('alice')(post, 'POST');
  assert.equal(replay.status, 200);
  assert.deepEqual(await replay.json(), receipt);
  const file = await as('alice')('november/csv');
  assert.equal(file.status, 200);
  assert.equal(file.headers.get('Cache-Control'), 'private, no-store');
  assert.match(file.headers.get('Content-Type') ?? '', /^text\/csv/);
  const csv = await file.text();
  assert.match(csv, /^account,month,row,total_cents\nalice,2026-11,0,0\n/);
  assert.equal(csv.trimEnd().split('\n').length, receipt.rows + 1);
  assert.equal(Buffer.byteLength(csv), receipt.bytes);
  assert.equal(createHash('sha256').update(csv).digest('hex'), receipt.sha256);

  assert.equal((await as(null)('november/csv')).status, 401);
  assert.equal((await as('bob')('november?owner=alice')).status, 404);
  assert.equal((await as('bob')('november/csv?owner=alice')).status, 404);
  assert.equal((await as('bob')('november?month=2026-12', 'POST')).status, 202);
  assert.equal((await as('bob')('november/csv')).status, 202);
  const other = workNext();
  assert.equal(other.month, '2026-12');
  assert.notEqual(other.sha256, receipt.sha256);
  assert.deepEqual(await (await as('bob')('november')).json(), other);
  assert.deepEqual(await (await as('alice')('november')).json(), receipt);

  // A stored CSV can change without changing length. Do not serve it or run the job again.
  const db = new DatabaseSync(join(cwd, '.csv-exports/exports.sqlite'));
  try {
    db.prepare("UPDATE exports SET csv = 'X' || substr(csv, 2) WHERE owner = ? AND id = ?").run(
      'alice',
      'november',
    );
  } finally {
    db.close();
  }
  const damaged = await as('alice')('november/csv');
  assert.equal(damaged.status, 500);
  assert.equal(damaged.headers.has('Content-Disposition'), false);
  assert.deepEqual(await damaged.json(), {
    error: { code: 'INVALID_EXPORT', message: 'Could not verify the saved file.' },
  });
  assert.equal((await as('bob')('november/csv')).status, 200);
  assert.deepEqual(workNext(), { status: 'idle' });
});
