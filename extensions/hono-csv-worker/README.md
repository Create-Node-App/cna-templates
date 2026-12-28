# Hono CSV worker

Add a CSV export route and a separate SQLite worker to `hono-starter`. This
extension uses Node 24.20+ and the starter's Hono dependency. It adds no
scripts or dependencies and leaves route registration to the application.

```sh
npx create-awesome-node-app my-api --template hono-starter --addons hono-csv-worker
cd my-api
npm test -- tests/csv-worker.test.ts
```

See the [generated guide](./docs/CSV_EXPORT.md) for the HTTP contract, session
lookup, worker command and storage limits.
