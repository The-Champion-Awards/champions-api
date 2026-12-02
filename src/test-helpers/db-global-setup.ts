import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

import pg from 'pg';
import type { TestProject } from 'vitest/node';

import { testDatabaseUrl } from './test-database-url.js';

// Lets database tests read the URL with `inject('testDatabaseUrl')`, typed.
declare module 'vitest' {
  export interface ProvidedContext {
    testDatabaseUrl: string;
  }
}

/**
 * Runs once before the database tests (the `db` project in vitest.config.ts):
 * creates the test database if it doesn't exist, applies every migration to
 * it, and hands its URL to the tests.
 */
export default async function setup(project: TestProject): Promise<void> {
  // `npm test` doesn't load .env, so load it here, as prisma7.config.ts does.
  // CI has no .env and sets DATABASE_URL directly.
  if (existsSync('.env')) process.loadEnvFile('.env');

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be set to run database tests (see .env.example)');
  }

  const url = testDatabaseUrl(databaseUrl);
  await createDatabaseIfMissing(url);

  // The same command CI and production use, so tests run against the real schema.
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  });

  project.provide('testDatabaseUrl', url);
}

async function createDatabaseIfMissing(url: string): Promise<void> {
  const name = new URL(url).pathname.slice(1);

  // CREATE DATABASE has to run while connected to some other database;
  // `postgres` is the default one every server has.
  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const client = new pg.Client({ connectionString: adminUrl.toString() });

  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (rowCount === 0) {
      // Names can't be query parameters; escapeIdentifier quotes it safely.
      await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
    }
  } finally {
    await client.end();
  }
}
