import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Writable } from 'node:stream';
import { inspect } from 'node:util';
import { describe, expect, it } from 'vitest';
import {
  BOOTSTRAP_KEYS,
  ConfigError,
  DEFAULT_ENV_FILE,
  defaultDataDir,
  loadBootstrapSettings,
} from '../src/config.js';
import { initDatabase } from '../src/db/migrate.js';
import { createLogger } from '../src/logger.js';
import { tempDir, track } from './helpers.js';

const TOKEN = 'lip_supersecret123';

function load(env: Record<string, string> = {}, envFileContent?: string) {
  const dir = tempDir();
  const envFile = join(dir, '.env');
  if (envFileContent !== undefined) writeFileSync(envFile, envFileContent);
  return loadBootstrapSettings({ env, envFile, dataDir: join(dir, 'data') });
}

describe('loadBootstrapSettings', () => {
  it('uses defaults without .env and environment', () => {
    const dir = tempDir();
    const settings = loadBootstrapSettings({
      env: {},
      envFile: join(dir, 'missing.env'),
      dataDir: join(dir, 'data'),
    });
    expect(settings.databasePath).toBe(join(dir, 'data', 'opening2anki.db'));
    expect(settings.ankiConnectUrl).toBe('http://localhost:8765');
    expect(settings.stockfishPath).toBe('stockfish');
    expect(settings.engineThreads).toBe(1);
    expect(settings.engineHashMb).toBe(128);
    expect(settings.lichessApiToken).toBeUndefined();
    expect(settings.mastersExplorerUrl).toBe('https://explorer.lichess.ovh');
    expect(settings.settingSeeds).toEqual({});
  });

  it('defaults to the per-user data folder, independent of the working directory', () => {
    const settings = loadBootstrapSettings({ env: {}, envFile: join(tempDir(), 'none') });
    expect(settings.databasePath).toBe(join(defaultDataDir(), 'opening2anki.db'));
    expect(defaultDataDir().toLowerCase()).toContain('opening2anki');
    if (process.platform === 'win32' && process.env.LOCALAPPDATA !== undefined) {
      expect(defaultDataDir()).toBe(join(process.env.LOCALAPPDATA, 'opening2anki', 'Data'));
    }
  });

  it('creates the data folder on demand', () => {
    const settings = load();
    expect(existsSync(join(settings.databasePath, '..'))).toBe(false);
    track(initDatabase(settings.databasePath).db);
    expect(existsSync(settings.databasePath)).toBe(true);
  });

  it('reads overrides from .env', () => {
    const settings = load(
      {},
      'ANKICONNECT_URL=http://127.0.0.1:9999\nENGINE_THREADS=4\nDATABASE_PATH=D:/chess/o2a.db\nMASTERS_EXPLORER_URL=http://127.0.0.1:9998\n',
    );
    expect(settings.ankiConnectUrl).toBe('http://127.0.0.1:9999');
    expect(settings.engineThreads).toBe(4);
    expect(settings.mastersExplorerUrl).toBe('http://127.0.0.1:9998');
    expect(settings.databasePath).toBe(resolve('D:/chess/o2a.db'));
  });

  it('lets the environment win over .env', () => {
    const settings = load({ ENGINE_HASH_MB: '512' }, 'ENGINE_HASH_MB=256\n');
    expect(settings.engineHashMb).toBe(512);
  });

  it('collects seed values for user settings', () => {
    const settings = load({ LICHESS_USERNAME: 'alice' }, 'CHESSCOM_USERNAME=bob\n');
    expect(settings.settingSeeds).toEqual({ lichess_username: 'alice', chesscom_username: 'bob' });
  });

  it('rejects invalid values naming the key', () => {
    expect(() => load({ ENGINE_THREADS: 'many' })).toThrow(ConfigError);
    expect(() => load({ ANKICONNECT_URL: 'not a url' })).toThrow(/ANKICONNECT_URL/);
    expect(() => load({ MASTERS_EXPLORER_URL: 'explorer' })).toThrow(/MASTERS_EXPLORER_URL/);
  });

  it('reads the default .env from the backend folder', () => {
    expect(DEFAULT_ENV_FILE).toBe(resolve(import.meta.dirname, '..', '.env'));
  });
});

describe('Lichess API token', () => {
  it('is available to its service but never serialised', () => {
    const settings = load({ LICHESS_API_TOKEN: TOKEN });
    expect(settings.lichessApiToken?.reveal()).toBe(TOKEN);
    expect(JSON.stringify(settings)).not.toContain(TOKEN);
    expect(inspect(settings, { depth: 10 })).not.toContain(TOKEN);
    expect(String(settings.lichessApiToken)).not.toContain(TOKEN);
    expect(`${settings.lichessApiToken}`).toBe('[redacted]');
  });

  it('never appears in log output', () => {
    const settings = load({}, `LICHESS_API_TOKEN=${TOKEN}\n`);
    const lines: string[] = [];
    const destination = new Writable({
      write(chunk, _encoding, done) {
        lines.push(String(chunk));
        done();
      },
    });
    const log = createLogger({ destination });
    log.info({ settings }, 'settings loaded');
    log.info({ lichessApiToken: TOKEN, headers: { authorization: `Bearer ${TOKEN}` } }, 'raw');
    log.info({ request: { token: TOKEN } }, 'nested');
    const output = lines.join('');
    expect(lines).toHaveLength(3);
    expect(output).not.toContain(TOKEN);
    expect(output).toContain('[redacted]');
  });

  it('logs to stdout by default', () => {
    expect(createLogger().level).toBe('info');
  });
});

describe('.env.example', () => {
  it('documents every bootstrap key and the seed keys', () => {
    const example = readFileSync(resolve(import.meta.dirname, '..', '.env.example'), 'utf8');
    for (const key of [...BOOTSTRAP_KEYS, 'LICHESS_USERNAME', 'CHESSCOM_USERNAME']) {
      expect(example, key).toMatch(new RegExp(`^${key}=`, 'm'));
    }
  });
});
