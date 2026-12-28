# Export a CSV in a separate process

Use Node 24.20+ with the starter's dependencies installed. From the project
root, run the example before connecting it to your API.

```sh
npm test -- tests/csv-worker.test.ts
```

This sends in-memory Hono requests, discards the first response, reopens a
temporary SQLite database, retries and launches a separate worker. It checks
the 100,000-row synthetic download and removes the temporary files. It needs
no server, credentials or network.

## Connect the route

Add the imports to `src/app.ts` and register the route inside `createApp`
after your authentication middleware. Supply `accountFromSession` from your
application. It must return a stable, authorized account ID or `null`, and
can be async. Never take this value from a request parameter.

```ts
import { exportRoutes } from "./routes/exports/index.js";
import { CsvExports } from "./routes/exports/worker.js";

// Inside createApp, before return app
const queue = new CsvExports();
app.route("/exports", exportRoutes(queue, accountFromSession));
```

Keep the queue open for the lifetime of the API and call `queue.close()` at
shutdown. Apply your usual CSRF protection and request limits before exposing
the route.

1. Send an authenticated `POST /exports/november?month=2026-11`. A pending
   request returns `202` and `Location: /exports/november`. Choose an ID
   before sending. Use 1–64 letters, digits, dots, underscores or hyphens,
   starting with a letter or digit. Retry with the same ID and month if the
   response gets lost. This returns the existing receipt (`200` when finished).
   A different month for the same ID returns `409` within that account.
2. From the same project root in another terminal, run
   `node src/routes/exports/worker.ts work-next`. Each invocation handles
   one pending job. Repeat until the worker reports `idle`.
3. Read `GET /exports/november` for the status, row count, byte count and
   SHA-256 digest. Fetch `GET /exports/november/csv` for the finished file.
   The download returns `202` while pending. Other accounts get `404`.
   Before sending the CSV, the route checks its byte count and digest against
   the saved receipt. If it returns `500 INVALID_EXPORT`, keep the original
   ID and check the stored file and receipt before using the report.

## Limits

Both processes need the same private local disk. Keep `.csv-exports/` out
of public file serving. This small example buffers the CSV in memory and
retains finished files in SQLite. Set retention and size limits before using
real data. The sample calculation uses fixed synthetic rows for every account.
Scope real data to the job's owner and escape CSV fields for your consumers.

If the database is busy, the route returns `503`. Wait for the `Retry-After`
interval and retry with the same account, ID and month. A worker that
encounters a busy database can exit with an error. Rerun it once the
writer finishes.

If a worker dies before committing, rerun it. Two workers can compute the
same export, but only one result is saved. Keep the calculation free of side
effects such as sending mail.
