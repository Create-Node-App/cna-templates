// Adapted from first-export/worker.mjs. See NOTICE for the original MIT license.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// Pure calculation. Repeating it after a crash produces the same file.
function buildExport(month: string) {
  const lines = ['account,month,row,total_cents'];
  for (let i = 0; i < 100_000; i++) lines.push(`alice,${month},${i},${(17 * i) % 997}`);
  return { csv: lines.join('\n') + '\n', rows: lines.length - 1 };
}

const digest = (csv: string) => createHash('sha256').update(csv).digest('hex');

const directory = '.csv-exports';
const filename = 'exports.sqlite';

export class CsvExports {
  private readonly db: DatabaseSync;

  constructor(folder = directory) {
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(join(folder, filename));
    this.db.exec(`CREATE TABLE IF NOT EXISTS exports (
      owner TEXT NOT NULL, id TEXT NOT NULL, month TEXT NOT NULL,
      rows INTEGER, bytes INTEGER, sha256 TEXT, csv TEXT,
      PRIMARY KEY (owner, id)
    )`);
  }

  request(owner: string, id: string, month: string) {
    this.db
      .prepare(
        'INSERT INTO exports (owner, id, month) VALUES (?, ?, ?) ON CONFLICT(owner, id) DO NOTHING',
      )
      .run(owner, id, month);
    const saved = this.status(owner, id);
    return saved?.month === month ? saved : undefined;
  }

  status(owner: string, id: string) {
    const saved = this.db
      .prepare('SELECT month, rows, bytes, sha256 FROM exports WHERE owner = ? AND id = ?')
      .get(owner, id) as
      | { month: string; rows: number | null; bytes: number | null; sha256: string | null }
      | undefined;
    if (!saved) return;
    const { month, rows, bytes, sha256 } = saved;
    if (sha256 === null) return { id, month, status: 'pending' };
    return { id, month, status: 'succeeded', rows, bytes, sha256 };
  }

  csv(owner: string, id: string) {
    // Read the file and its receipt from the same SQLite snapshot.
    const saved = this.db
      .prepare('SELECT csv, bytes, sha256 FROM exports WHERE owner = ? AND id = ?')
      .get(owner, id);
    if (!saved) return;
    const { csv, bytes, sha256 } = saved;
    if (csv === null && bytes === null && sha256 === null) return { status: 'pending' } as const;
    if (typeof csv !== 'string' || Buffer.byteLength(csv) !== bytes || digest(csv) !== sha256) {
      return { status: 'invalid' } as const;
    }
    return { status: 'succeeded', csv } as const;
  }

  workNext() {
    const job = this.db
      .prepare('SELECT owner, id, month FROM exports WHERE sha256 IS NULL ORDER BY rowid LIMIT 1')
      .get() as { owner: string; id: string; month: string } | undefined;
    if (!job) return { status: 'idle' };

    // No transaction during the calculation. If workers race, only the first commit wins.
    const { owner, id, month } = job;
    const { csv, rows } = buildExport(month);
    const sha256 = digest(csv);
    this.db
      .prepare(
        `UPDATE exports SET rows = ?, bytes = ?, sha256 = ?, csv = ?
                     WHERE owner = ? AND id = ? AND sha256 IS NULL`,
      )
      .run(rows, Buffer.byteLength(csv), sha256, csv, owner, id);
    return this.status(owner, id);
  }

  close() {
    this.db.close();
  }
}

if (import.meta.main) {
  if (process.argv.length !== 3 || process.argv[2] !== 'work-next') {
    throw new Error('Usage: node src/routes/exports/worker.ts work-next');
  }
  if (!existsSync(join(directory, filename))) {
    throw new Error('Request an export first and run the worker from the API project root.');
  }
  const queue = new CsvExports();
  try {
    console.log(JSON.stringify(queue.workNext()));
  } finally {
    queue.close();
  }
}
