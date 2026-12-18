import type { z } from 'zod';

import { HttpError } from '../http-error.js';

/**
 * Checks a request body against a zod schema and returns it typed. If it
 * doesn't match, throws a 400 listing every problem, so write the schema's
 * messages as sentences a user can read.
 */
export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);

  if (!result.success) {
    const message = result.error.issues.map((issue) => issue.message).join(' ');
    throw new HttpError(400, 'invalid_request', message);
  }

  return result.data;
}
