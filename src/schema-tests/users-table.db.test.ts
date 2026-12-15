import { describe, expect, it } from 'vitest';

import { useTestDatabase } from '../test-helpers/test-database.js';

const prisma = useTestDatabase();

// Integration tests: the users table's role column, the first Postgres enum in
// the schema. The unique email isn't retested here; the year table already
// covers unique rules.

describe('users table', () => {
  it('gives a new user the "user" role when none is set', async () => {
    const user = await prisma.user.create({
      data: { email: 'ada@example.com', passwordHash: 'not-a-real-hash' },
    });

    expect(user.role).toBe('user');
  });

  // TypeScript won't let Prisma send an unknown role, so this uses raw SQL to
  // check that the database itself refuses one.
  it('rejects a role that is not in the enum', async () => {
    await expect(
      prisma.$executeRaw`
        INSERT INTO users (email, password_hash, role, updated_at)
        VALUES ('ada@example.com', 'not-a-real-hash', 'owner', now())
      `,
    ).rejects.toThrow(/invalid input value for enum user_role/);
  });
});
