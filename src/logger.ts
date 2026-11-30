import { pino, type Logger } from 'pino';

import type { Config } from './config.js';

/**
 * Builds the app's logger. Logs are JSON lines on stdout; in production the
 * platform (e.g. CloudWatch) collects them.
 *
 * Takes only the config fields it reads, so callers (and tests) don't need a
 * full config.
 */
export function createLogger(config: Pick<Config, 'LOG_LEVEL'>): Logger {
  return pino({ level: config.LOG_LEVEL });
}
