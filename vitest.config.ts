import { defineConfig } from 'vitest/config';

// Two groups of tests (Vitest "projects"), so `npm test` runs both:
// - unit: everything that doesn't touch a database. Files run in parallel.
// - db: integration tests against a real Postgres test database, named
//   `*.db.test.ts`. Files run one at a time, so one file emptying the tables
//   can't wipe rows another file is using mid-test.
export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts'],
          exclude: ['src/**/*.db.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'db',
          include: ['src/**/*.db.test.ts'],
          globalSetup: ['src/test-helpers/db-global-setup.ts'],
          fileParallelism: false,
        },
      },
    ],
  },
});
