import { describe, expect, it } from 'vitest';

import { createLogger } from './logger.js';

describe('createLogger', () => {
  it('uses the configured LOG_LEVEL', () => {
    expect(createLogger({ LOG_LEVEL: 'debug' }).level).toBe('debug');
  });
});
