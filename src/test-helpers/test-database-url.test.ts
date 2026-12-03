import { describe, expect, it } from 'vitest';

import { testDatabaseUrl } from './test-database-url.js';

// Unit tests: pure string handling, no database.
describe('testDatabaseUrl', () => {
  it('adds _test to the database name', () => {
    expect(testDatabaseUrl('postgres://joe@localhost:5432/champions')).toBe(
      'postgres://joe@localhost:5432/champions_test',
    );
  });

  it('keeps the credentials, host, port, and options', () => {
    expect(
      testDatabaseUrl('postgres://champions:secret@db.internal:6543/champions?sslmode=require'),
    ).toBe('postgres://champions:secret@db.internal:6543/champions_test?sslmode=require');
  });

  it('refuses a URL with no database name', () => {
    expect(() => testDatabaseUrl('postgres://joe@localhost:5432')).toThrow(
      'DATABASE_URL has no database name',
    );
  });
});
