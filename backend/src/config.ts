import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspect } from 'node:util';
import dotenv from 'dotenv';
import envPaths from 'env-paths';
import { z } from 'zod';
import { SETTING_KEYS, seedEnvName } from './settings/schema.js';

const REDACTED = '[redacted]';

/**
 * A secret value that never shows up in `JSON.stringify`, `util.inspect`, string conversion or
 * logs. Use {@link Secret.reveal} only where the value is sent to its service.
 */
export class Secret {
  readonly #value: string;

  constructor(value: string) {
    this.#value = value;
  }

  reveal(): string {
    return this.#value;
  }

  toJSON(): string {
    return REDACTED;
  }

  toString(): string {
    return REDACTED;
  }

  [inspect.custom](): string {
    return REDACTED;
  }
}

const optionalText = z
  .string()
  .trim()
  .transform((value) => (value === '' ? undefined : value))
  .optional();

const positiveInt = (fallback: number, max: number) =>
  z
    .string()
    .trim()
    .optional()
    .transform((value) => (value === undefined || value === '' ? fallback : Number(value)))
    .pipe(z.number().int().min(1).max(max));

/** Environment keys read at start; changing them requires a restart. */
export const bootstrapEnvSchema = z.object({
  DATABASE_PATH: optionalText,
  STOCKFISH_PATH: optionalText,
  ENGINE_THREADS: positiveInt(1, 1024),
  ENGINE_HASH_MB: positiveInt(128, 65536),
  ANKICONNECT_URL: optionalText.pipe(z.url().optional()),
  LICHESS_API_TOKEN: optionalText,
  MASTERS_EXPLORER_URL: optionalText.pipe(z.url().optional()),
});

export const BOOTSTRAP_KEYS = Object.keys(bootstrapEnvSchema.shape);

export interface BootstrapSettings {
  /** Absolute path of the SQLite database file. */
  databasePath: string;
  /** Stockfish executable, a bare name is looked up on PATH. */
  stockfishPath: string;
  engineThreads: number;
  engineHashMb: number;
  ankiConnectUrl: string;
  lichessApiToken: Secret | undefined;
  /** Base URL of the Lichess opening explorer (Masters database); overridable for tests. */
  mastersExplorerUrl: string;
  /** Environment values for user settings, used only to seed an empty settings table. */
  settingSeeds: Record<string, string>;
}

export interface LoadOptions {
  /** Process environment; defaults to `process.env`. Wins over the `.env` file. */
  env?: NodeJS.ProcessEnv;
  /** Path of the `.env` file; defaults to `backend/.env`. A missing file is fine. */
  envFile?: string;
  /** Per-user data folder; defaults to the OS application data folder. */
  dataDir?: string;
}

export const DEFAULT_MASTERS_EXPLORER_URL = 'https://explorer.lichess.ovh';

/** Default `.env` location: the backend workspace folder. */
export const DEFAULT_ENV_FILE = fileURLToPath(new URL('../.env', import.meta.url));

/** Per-user application data folder, e.g. `%LOCALAPPDATA%\opening2anki\Data` on Windows. */
export function defaultDataDir(): string {
  return envPaths('opening2anki', { suffix: '' }).data;
}

export class ConfigError extends Error {
  override name = 'ConfigError';
}

/** Reads and validates the bootstrap settings from the environment and the optional `.env`. */
export function loadBootstrapSettings(options: LoadOptions = {}): BootstrapSettings {
  const envFile = options.envFile ?? DEFAULT_ENV_FILE;
  const fileValues = existsSync(envFile) ? dotenv.parse(readFileSync(envFile, 'utf8')) : {};
  const merged: Record<string, string | undefined> = {
    ...fileValues,
    ...(options.env ?? process.env),
  };

  const parsed = bootstrapEnvSchema.safeParse(
    Object.fromEntries(BOOTSTRAP_KEYS.map((key) => [key, merged[key]])),
  );
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => `${String(issue.path[0])}: ${issue.message}`);
    throw new ConfigError(`Invalid configuration: ${fields.join('; ')}`);
  }
  const env = parsed.data;

  const settingSeeds: Record<string, string> = {};
  for (const key of SETTING_KEYS) {
    const value = merged[seedEnvName(key)];
    if (value !== undefined && value.trim() !== '') settingSeeds[key] = value;
  }

  return {
    databasePath: resolve(
      env.DATABASE_PATH ?? join(options.dataDir ?? defaultDataDir(), 'opening2anki.db'),
    ),
    stockfishPath: env.STOCKFISH_PATH ?? 'stockfish',
    engineThreads: env.ENGINE_THREADS,
    engineHashMb: env.ENGINE_HASH_MB,
    ankiConnectUrl: env.ANKICONNECT_URL ?? 'http://localhost:8765',
    lichessApiToken:
      env.LICHESS_API_TOKEN === undefined ? undefined : new Secret(env.LICHESS_API_TOKEN),
    mastersExplorerUrl: env.MASTERS_EXPLORER_URL ?? DEFAULT_MASTERS_EXPLORER_URL,
    settingSeeds,
  };
}
