# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

**champions-api** is a Node.js/TypeScript backend that will replace Supabase for the Champions app. It is also a portfolio project, so favor clear, idiomatic, well-tested code that demonstrates the target stack over shortcuts.

Read these first:

- `docs/architecture.md`: target stack and the decisions log. Update it as decisions are made.
- `docs/supabase-migration.md`: the Supabase tables, RPCs, auth, and storage to replace, plus the switch-over plan.
- `_plan/roadmap.md` (gitignored): week-by-week schedule and where the last session left off. Read it at the start of a session and update it at the end.

## Commands

Node 24 is pinned in `.nvmrc`; run `nvm use` first (the machine default may be older). For local settings, `cp .env.example .env`; the app won't start without a valid `DATABASE_URL` (see Local database below).

- `npm run dev`: run `src/server.ts` with reload on save (tsx); loads `.env` if present and serves on `PORT` (default 3000)
- `npm run build` / `npm start`: compile to `dist/` (via `tsconfig.build.json`, which skips tests) and run it, loading `.env` if present
- `npm run typecheck`: TypeScript check without emitting (includes tests)
- `npm test` / `npm run test:watch`: Vitest + Supertest; tests live next to the code as `*.test.ts`, except tests of the database schema itself, which live in `src/schema-tests/` (one file per group of tables). Two Vitest projects (`vitest.config.ts`): `unit` (parallel, no database) and `db` (`*.db.test.ts`, one file at a time, against a `<name>_test` database derived from `DATABASE_URL`, created and migrated automatically; `useTestDatabase()` empties every table before each test). Run one with `npx vitest run --project db`
- `npm run lint` / `npm run lint:fix`: ESLint with type-aware `typescript-eslint` strict rules
- `npm run format` / `npm run format:check`: Prettier
- `npm run db:generate`: generate the Prisma client into `src/generated/prisma/` (gitignored); run after `npm install` and after pulling schema changes, or typecheck fails
- `npm run db:migrate -- --name <change>`: after editing `prisma/schema.prisma`, create a migration in `prisma/migrations/` and apply it to the local database
- `npm run db:deploy`: apply pending migrations without creating new ones (CI and production)
- `npm run db:seed`: insert the reference data (years, media types, categories, app config; `src/seed.ts`, copied from Supabase) into an empty database. Run it once per database: on a seeded one it fails and saves nothing. After `prisma migrate reset`, run it yourself (Prisma 7 doesn't). It runs through `tsx`, a devDependency; production will run the compiled `dist/seed-script.js` (decided in Phase 8)

TypeScript is strict ESM (`module: NodeNext`), so relative imports need the `.js` extension, e.g. `import { app } from './app.js'`.

## Local database

PostgreSQL 17 (matching production on AWS RDS), reached through `DATABASE_URL` in `.env`. Use either setup; both listen on port 5432, so run only one at a time.

- **Docker:** `docker compose up -d` starts it from `docker-compose.yml` with a `champions` database; the default `DATABASE_URL` in `.env.example` already matches. Stop with `docker compose down` (add `-v` to wipe the data).
- **Postgres.app** (for Macs too old for current Docker Desktop, like the main dev machine): create a PostgreSQL 17 server and click Initialize, run `createdb champions` once, and set `DATABASE_URL=postgres://<your Mac username>@localhost:5432/champions` (no password). Its command-line tools are in `/Applications/Postgres.app/Contents/Versions/17/bin`.

CI starts its own Postgres 17 container for every run (`services:` in `.github/workflows/ci.yml`), set up like `docker-compose.yml`; keep the two in sync. CI applies every migration to that empty database.

The schema lives in `prisma/schema.prisma` (Prisma, decision 3); `prisma7.config.ts` loads `.env` with Node's built-in loader, since the Prisma CLI doesn't. Table and column names stay snake_case, mapped to camelCase with `@map`/`@@map`. Commit each generated migration; never edit one that has been merged.

## The Flutter client

The Flutter app lives at `/Users/joeschneider/Development/champions` and is added as an additional working directory (`.claude/settings.local.json`). Its own `CLAUDE.md` is not loaded automatically; read it when you need client context.

Files that define what this API must provide:

- `lib/constants/supabase.constants.dart` — every table and RPC name the client uses
- `lib/api/*.api.dart` — one service per domain (account, app_config, bracket, category, comment, feature_request, leaderboard, user_list, user_list_count, year); each Supabase call here becomes an endpoint
- `lib/services/auth_service.dart` — sign-in/out, password change, auth-state stream
- `lib/class/` — domain models; their `fromJson` factories define the response shapes the client expects
- `lib/api/tmdb.api.dart` — TMDB integration (currently client-side)
