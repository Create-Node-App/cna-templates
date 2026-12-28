import { Hono, type Context } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import type { CsvExports } from './worker.js';

type OwnerFromSession = (context: Context) => string | null | Promise<string | null>;

export function exportRoutes(queue: CsvExports, ownerFromSession: OwnerFromSession) {
  const api = new Hono<{ Variables: { exportOwner: string } }>();

  api.use('*', async (c, next) => {
    c.header('Cache-Control', 'private, no-store');
    const owner = await ownerFromSession(c);
    if (!owner) {
      return c.json({ error: { code: 'UNAUTHORIZED', message: 'Sign in first.' } }, 401);
    }
    c.set('exportOwner', owner);
    await next();
  });

  api.onError((error, c) => {
    // A worker may be saving a file. Waiting here would block the API event loop.
    if (
      'code' in error &&
      error.code === 'ERR_SQLITE_ERROR' &&
      'errcode' in error &&
      error.errcode === 5
    ) {
      c.header('Retry-After', '1');
      return c.json({ error: { code: 'BUSY', message: 'Retry with the same ID.' } }, 503);
    }
    throw error;
  });

  const params = z.object({ id: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/) });
  const query = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) });

  api.post('/:id', zValidator('param', params), zValidator('query', query), (c) => {
    const { id } = c.req.valid('param');
    const { month } = c.req.valid('query');
    const saved = queue.request(c.get('exportOwner'), id, month);
    if (!saved) {
      return c.json(
        { error: { code: 'CONFLICT', message: 'Choose a new ID for this month.' } },
        409,
      );
    }
    c.header('Location', c.req.path);
    return c.json(saved, saved.status === 'pending' ? 202 : 200);
  });

  const missing = { error: { code: 'NOT_FOUND', message: 'Unknown export.' } };

  api.get('/:id', (c) => {
    const saved = queue.status(c.get('exportOwner'), c.req.param('id'));
    return saved ? c.json(saved) : c.json(missing, 404);
  });

  api.get('/:id/csv', (c) => {
    const file = queue.csv(c.get('exportOwner'), c.req.param('id'));
    if (!file) return c.json(missing, 404);
    if (file.status === 'pending') return c.json(file, 202);
    if (file.status === 'invalid') {
      return c.json(
        { error: { code: 'INVALID_EXPORT', message: 'Could not verify the saved file.' } },
        500,
      );
    }
    c.header('Content-Type', 'text/csv; charset=utf-8');
    c.header('Content-Disposition', 'attachment; filename="export.csv"');
    return c.body(file.csv);
  });

  return api;
}
