import bcrypt from 'bcrypt';
import { pino } from 'pino';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../app.js';
import { useTestDatabase } from '../test-helpers/test-database.js';

const prisma = useTestDatabase();
const app = createApp(pino({ level: 'silent' }), prisma);

// Integration tests: real requests through the route, service, and repository
// to the test database.
describe('POST /auth/signup', () => {
  it('creates a user with an account and returns the user without the password', async () => {
    const res = await request(app)
      .post('/auth/signup')
      .send({ email: 'ada@example.com', password: 'Passw0rd!' });

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: 'ada@example.com' },
      include: { account: true },
    });
    expect(res.status).toBe(201);
    // toEqual fails on extra fields, so this also proves no hash is sent.
    expect(res.body).toEqual({ user: { id: user.id, email: 'ada@example.com', role: 'user' } });
    expect(user.account).not.toBeNull();
  });

  // 72 bytes is the longest password bcrypt reads in full.
  it('stores a bcrypt hash that matches the password, up to 72 bytes', async () => {
    const password = 'Passw0rd!' + 'a'.repeat(63);

    const res = await request(app)
      .post('/auth/signup')
      .send({ email: 'ada@example.com', password });

    expect(res.status).toBe(201);
    const { passwordHash } = await prisma.user.findFirstOrThrow();
    expect(passwordHash).not.toContain(password);
    expect(await bcrypt.compare(password, passwordHash)).toBe(true);
  });

  // The shortest password allowed. auth.routes.test.ts checks that 7 is refused.
  it('accepts a password of exactly 8 characters', async () => {
    const res = await request(app)
      .post('/auth/signup')
      .send({ email: 'ada@example.com', password: 'Passw0r!' });

    expect(res.status).toBe(201);
  });

  it('refuses an email that is already used, even in different case', async () => {
    await request(app)
      .post('/auth/signup')
      .send({ email: 'ada@example.com', password: 'Passw0rd!' });

    const res = await request(app)
      .post('/auth/signup')
      .send({ email: ' Ada@Example.com ', password: 'Different1!' });

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ error: { code: 'email_taken' } });
    expect(await prisma.user.count()).toBe(1);
  });

  it('ignores a role sent by the client', async () => {
    await request(app)
      .post('/auth/signup')
      .send({ email: 'ada@example.com', password: 'Passw0rd!', role: 'admin' });

    expect(await prisma.user.findFirstOrThrow()).toMatchObject({ role: 'user' });
  });
});
