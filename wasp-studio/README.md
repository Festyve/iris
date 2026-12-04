# Second Cursor Wasp archive

An actual Wasp 0.26.1 app with a SQLite-backed design project archive. Wasp generates and serves the React archive page, Express APIs and Prisma database access. No hosted database or paid service is required.

## Run

The archive is optional. Iris can edit, export, and retain local projects in the browser without Wasp. To add a SQLite archive, use Node 24.22.1 or newer on macOS, Linux, or Windows through WSL. Install the exact Wasp CLI once:

```sh
npm install --global @wasp.sh/wasp-cli@0.26.1
cd wasp-studio
wasp install
wasp db migrate-dev --name archive
sh start-local.sh
```

The archive UI is `http://127.0.0.1:3003`. The API uses port **3002**. For the studio's server-side adapter, set `WASP_BACKEND_URL=http://127.0.0.1:3002` in the root ignored environment file. Requests must come from loopback and use a localhost/loopback Host header. This is a local hackathon archive, not a public multi-user service. Add Wasp authentication before public deployment. Wasp 0.26 requires CLI flags for development ports; do not set `PORT` or `WASP_SERVER_URL` in `.env.server`.

You can also return to the root and run `npm start` after setup. It will reuse a healthy archive or launch the prepared archive on the default port. A non-default `WASP_BACKEND_URL` must already be running. Without a ready archive, browser saves continue normally. To use a specific Wasp installation, explicitly set `WASP_CLI_JS` to its local JavaScript entry point.

## API contract

- `GET /studio-api/health` -> `{provider:"wasp",status:"ready",storage:"sqlite",projects:number}`. This actually queries the database.
- `GET /studio-api/projects` -> `{provider:"wasp",projects:[{id,title,revision,createdAt,updatedAt}]}`.
- `GET /studio-api/projects/:id` -> `{provider:"wasp",id,revision,updatedAt,project}`; missing records return 404.
- `PUT /studio-api/projects/:id` accepts `{project:{...},expectedRevision?:number}` and returns the saved record. Use `expectedRevision:0` to create, the last returned revision for guarded updates, or omit for local last-write-wins storage. Conflicts return 409.

Project IDs are 1–80 letters, digits, underscores or hyphens. Metadata is limited to 64 KB and depth 16. Save reference IDs/decisions and version **manifests**; keep large HTML/image artifacts in the studio's own artifact store. Unknown nested data is stored as data and never executed.

For additional local protection, set `WASP_STUDIO_TOKEN` in `.env.server`; callers must then supply `Authorization: Bearer <token>`. Never put this token into a public client bundle. The root studio backend should proxy archive requests after its existing session authorization.

## Checks

```sh
node --test tests/validation.test.mjs
wasp compile
```

On a throwaway checkout, the root smoke test can also exercise actual browser startup and SQLite persistence: `IRIS_SMOKE_DISPOSABLE=1 IRIS_SMOKE_ARCHIVE=1 node tests/browser/local-startup.mjs`. Run it from the root after both dependency installs, migration, and `npx playwright install chromium`; it creates a synthetic project in that checkout’s database.

Database files remain under ignored `.wasp/`. Commit `migrations/` so a fresh clone can recreate the schema.
