# Architecture

Champions API replaces Supabase as the backend for the [Champions Flutter app](https://github.com/The-Champion-Awards/champions), an annual awards platform where users rank media, results aggregate into leaderboards, and top entries are seeded into bracket tournaments.

This doc covers the target design and the decisions behind it. The move off Supabase is tracked separately in [supabase-migration.md](supabase-migration.md).

## Target architecture

The original target stack, kept as specified. Where the build differs, the reason is under [Decisions](#decisions).

| Layer    | Technology                                                                |
| -------- | ------------------------------------------------------------------------- |
| Client   | Flutter (existing) + React admin dashboard (new)                          |
| API      | Node.js / TypeScript / Express, layered: routes → services → repositories |
| Database | PostgreSQL on AWS RDS, migrations via node-pg-migrate or Prisma           |
| Auth     | JWT access + refresh rotation, bcrypt, role-based access control          |
| Jobs     | Scheduled TMDB refresh: queue, retry with backoff, dead-letter handling   |
| Cache    | Redis on the hot read path                                                |
| Tests    | Jest (unit) · Supertest (integration) · Playwright (end-to-end)           |
| Infra    | Docker · GitHub Actions · AWS (EC2 or ECS, RDS, S3) · CloudWatch          |

## Code structure

```
prisma/
  schema.prisma    the database schema: one model per table
  migrations/      generated SQL, one folder per change, applied in order
src/
  server.ts        starts the HTTP server and handles graceful shutdown
  config.ts        reads environment variables and validates them with zod at startup
  logger.ts        builds the pino logger from config
  db.ts            builds the Prisma client for DATABASE_URL
  app.ts           builds the Express app (middleware + routes); no listening, so tests can import it
  http-error.ts    HttpError: thrown by routes to send a specific error status and message
  middleware/      cross-cutting request handling, e.g. the 404 and error handlers
  routes/          HTTP layer: paths, input validation, response shape
  services/        business logic; no HTTP or SQL
  repositories/    data access; the only layer that talks to Postgres
  test-helpers/    shared test utilities (e.g. a logger that captures lines); not in the build
  generated/       Prisma's generated client (`npm run db:generate`); gitignored
```

A request flows `route → service → repository → database` and back. Each layer only calls the one below it, so business rules can be tested without HTTP, and queries can change without touching routes.

Configuration comes only from environment variables, never hardcoded values. `config.ts` validates them once at startup and the app refuses to start if any are missing or invalid, so a bad deploy fails immediately with a clear message. Locally, `npm run dev` and `npm start` load them from a gitignored `.env` file (copied from `.env.example`); in production the platform sets them directly.

Tests sit next to the code they cover (`health.routes.ts` → `health.routes.test.ts`). `tsconfig.build.json` leaves them and `test-helpers/` out of `dist/`.

Tests that need Postgres are named `*.db.test.ts` and run against a separate test database: `champions` → `champions_test`, so they can never empty the dev database. Before they start, Vitest's global setup creates it if needed and applies every migration. Each test starts with empty tables, and the files run one at a time so one file's cleanup can't remove rows another is using. Everything else runs in parallel with no database.

## Decisions

Numbered in the order they came up. Open ones stay listed until settled.

### 1. Migration strategy: big-bang rewrite

Avoid dual-write and split reads between Supabase and AWS. Supabase stays in production until a one-time switch-over. No data is copied across: the app has no real users yet, so the new database starts empty apart from seed data.

### 2. Repository layout: separate repo (`champions-api`)

Frontend and backend deploy, test, and version independently.

### 3. Database access: Prisma (not node-pg-migrate + raw SQL)

Prisma handles both schema migrations and queries. Most of this API's queries are straightforward reads and writes (profiles, lists, comments, brackets), which is where Prisma works best, and its generated client types every result from the schema, so renaming a column breaks the build instead of failing at runtime. Queries that need hand-written SQL, like the leaderboard aggregation, use Prisma's raw SQL support alongside the generated client. Prisma is also the most widely used ORM for Node and TypeScript. The ORM is open source and runs inside the app; Prisma's paid hosted products aren't needed.

node-pg-migrate with plain `pg` queries was the alternative: every query is visible SQL, with no generated layer in between, but result types would be written by hand and nothing would check them against the tables.

### 4. Test runner: Vitest (not Jest)

Native ESM and TypeScript with no extra config; Jest's ESM support is still experimental. Same `describe`/`it`/`expect` API.

### 5. Configuration: zod + Node's `--env-file`

`config.ts` validates env vars with zod at startup, so a bad deploy fails fast. Node 24 reads `.env` natively, so no `dotenv`.

### 6. Logging: pino

Structured JSON logs on stdout; the platform (CloudWatch in AWS) collects them, so the app never sends logs anywhere itself. pino is the standard fast logger for Node; winston is older, slower, and more configuration than we need.

### 7. Error responses: one small JSON envelope (not RFC 9457)

Every error is sent as `{ "error": { "code", "message", "requestId" } }`. `code` is stable for the client to branch on, `message` is safe to show users, and `requestId` matches the `X-Request-Id` header so a bug report points to the log line. The HTTP status is on the response itself, not repeated in the body.

Routes throw `HttpError` for errors meant for the client; Express's own client errors (e.g. malformed JSON) keep their 4xx status; anything else is a bug and becomes a generic 500, with the real error only in the request's log line. RFC 9457 Problem Details was considered: it suits APIs called by third parties, but this API has one first-party client, so its extra fields (`type`, `title`, `status`) add ceremony without benefit.

### 8. Local database: Docker Compose, with Postgres.app as an alternative

`docker-compose.yml` runs PostgreSQL 17, the version production will run on RDS, so anyone can start the database with one command. The main development Mac can't run current Docker Desktop (its macOS 13 support has ended), so it uses Postgres.app instead; both are real Postgres 17 reached through `DATABASE_URL`, so the app can't tell the difference. CI always runs Postgres in Docker, so the containerized setup is still exercised on every PR.

### 9. RPC logic: TypeScript services by default, SQL for heavy aggregation

The client calls 13 Supabase RPCs, Postgres functions that hold logic such as saving a list or deleting an account. Each becomes a TypeScript service function that queries through Prisma, so the logic lives in `src/` next to the routes that use it, is tested with Vitest like any other code, and is typed against the schema. The exception is work that crunches many rows, like ranking every user for the leaderboard: that stays as hand-written SQL run through Prisma's raw SQL support, so Postgres does it in one pass instead of the app loading every row. The question for each RPC is whether it is mostly rules (TypeScript) or mostly aggregation (SQL).

Keeping all 13 as SQL functions called from the API was the alternative: less to rewrite, but the logic would stay in the database, out of sight of the code that depends on it, and harder to test and debug.

### 10. Passwords: bcrypt, cost 12, 8 characters to 72 bytes

Sign-up stores a bcrypt hash, never the password. Cost 12 makes each guess slow for someone with a leaked database, without a delay a user would notice. Passwords need a lowercase letter, an uppercase letter, a number, and a special character, as the Flutter app already requires, and at least 8 characters. Anything over 72 bytes is refused, because bcrypt ignores the rest without saying so.

Sign-up answers `409 email_taken` for an email already in use. That does let someone check whether an address has an account, but hiding it would mean confirming every sign-up by email; rate limiting on the auth routes will slow down bulk checks.
