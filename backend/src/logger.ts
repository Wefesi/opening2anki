import pino, { type DestinationStream, type Logger } from 'pino';

/** Log paths that may carry secrets; pino replaces their values. */
export const REDACT_PATHS = [
  'token',
  'apiToken',
  'lichessApiToken',
  'LICHESS_API_TOKEN',
  'authorization',
  'headers.authorization',
  '*.token',
  '*.apiToken',
  '*.lichessApiToken',
  '*.LICHESS_API_TOKEN',
  '*.authorization',
  '*.headers.authorization',
];

export type { Logger };

export interface LoggerOptions {
  level?: string;
  /** Output stream; defaults to stdout. */
  destination?: DestinationStream;
}

/** Creates the application logger with secret redaction. */
export function createLogger(options: LoggerOptions = {}): Logger {
  const config = {
    level: options.level ?? 'info',
    redact: { paths: REDACT_PATHS, censor: '[redacted]' },
  };
  return options.destination === undefined ? pino(config) : pino(config, options.destination);
}
