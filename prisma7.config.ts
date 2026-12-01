// Outside tsconfig.json's `src/`, so the editor checks this file with default
// settings, which don't load Node's types. This line loads them.
/// <reference types="node" />

import { existsSync } from 'node:fs';

import { defineConfig } from 'prisma/config';

// The Prisma CLI doesn't read .env on its own. Load it the same way the app
// does (Node's built-in loader, no dotenv), and only if it exists: CI sets
// DATABASE_URL directly and has no .env file.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Read directly rather than with Prisma's env(), which throws when unset:
    // `prisma generate` doesn't need a database, so it should work without one.
    url: process.env.DATABASE_URL,
  },
});
