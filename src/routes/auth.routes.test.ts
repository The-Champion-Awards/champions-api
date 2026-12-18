import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { appWithoutDatabase } from '../test-helpers/app-without-database.js';

const email = 'ada@example.com';

// Integration tests without a database: each request is refused before any
// query runs.
describe('POST /auth/signup validation', () => {
  it.each([
    ['a missing email', { password: 'Passw0rd!' }, 'Email is required.'],
    ['an invalid email', { email: 'ada', password: 'Passw0rd!' }, 'Enter a valid email address.'],
    ['a missing password', { email }, 'Password is required.'],
    ['7 characters', { email, password: 'Passw0!' }, 'Password must be at least 8 characters.'],
    ['no lowercase letter', { email, password: 'PASSW0RD!' }, 'Password needs a lowercase letter.'],
    [
      'no uppercase letter',
      { email, password: 'passw0rd!' },
      'Password needs an uppercase letter.',
    ],
    ['no number', { email, password: 'Password!' }, 'Password needs a number.'],
    [
      'no special character',
      { email, password: 'Passw0rds' },
      'Password needs a special character.',
    ],
    ['73 bytes', { email, password: 'Passw0rd!' + 'a'.repeat(64) }, 'Password is too long.'],
    // 41 characters, but 73 bytes: each é takes two.
    [
      '73 bytes in 41 characters',
      { email, password: 'Passw0rd!' + 'é'.repeat(32) },
      'Password is too long.',
    ],
    [
      'several problems at once',
      { email: 'ada', password: 'Password!' },
      'Enter a valid email address. Password needs a number.',
    ],
  ])('refuses %s', async (_case, body, message) => {
    const res = await request(appWithoutDatabase()).post('/auth/signup').send(body);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: { code: 'invalid_request', message } });
  });

  it('refuses a request with no body', async () => {
    const res = await request(appWithoutDatabase()).post('/auth/signup');

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: { code: 'invalid_request', message: 'Send the request body as a JSON object.' },
    });
  });
});
