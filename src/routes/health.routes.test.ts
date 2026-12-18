import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { appWithoutDatabase } from '../test-helpers/app-without-database.js';

describe('GET /health', () => {
  it('returns 200 with status ok', async () => {
    const res = await request(appWithoutDatabase()).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
