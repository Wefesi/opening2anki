import { join } from 'node:path';
import { Writable } from 'node:stream';
import { beforeEach, describe, expect, it } from 'vitest';
import { createAppContext } from '../src/app_context.js';
import type { Db } from '../src/db/client.js';
import { initDatabase } from '../src/db/migrate.js';
import { settings } from '../src/db/schema.js';
import { createLogger } from '../src/logger.js';
import { defaultSettings, SETTING_KEYS, validateSettings } from '../src/settings/schema.js';
import {
  readSettings,
  SettingsValidationError,
  seedSettings,
  updateSettings,
} from '../src/settings/store.js';
import { tempDir, track } from './helpers.js';

const DEFAULTS = {
  lichess_username: '',
  chesscom_username: '',
  mistake_threshold_cp: 50,
  inaccuracy_threshold_cp: 30,
  habit_repeat_count: 2,
  mastery_streak: 3,
  quick_check_depth: 12,
  engine_depth: 18,
  verify_depth: 22,
  verify_margin_cp: 15,
  min_master_games: 10,
  max_opening_ply: 30,
  anki_deck_name: 'opening2anki',
  time_controls: ['rapid', 'classical'],
  initial_sync_games: 20,
};

function rejectedFields(db: Db, patch: Record<string, unknown>): string[] {
  try {
    updateSettings(db, patch);
  } catch (error) {
    expect(error).toBeInstanceOf(SettingsValidationError);
    return (error as SettingsValidationError).issues.map((issue) => issue.field);
  }
  throw new Error('update was accepted');
}

describe('user settings', () => {
  let db: Db;

  beforeEach(() => {
    db = track(initDatabase(join(tempDir(), 'settings.db')).db);
  });

  it('stores every setting with its default on first start', () => {
    expect(defaultSettings()).toEqual(DEFAULTS);
    expect(readSettings(db)).toEqual(DEFAULTS);
    const keys = db
      .select()
      .from(settings)
      .all()
      .map((row) => row.key);
    expect(keys.sort()).toEqual([...SETTING_KEYS].sort());
  });

  it('seeds missing settings from the environment', () => {
    const fresh = track(
      initDatabase(join(tempDir(), 'seed.db'), {
        settingSeeds: {
          lichess_username: 'alice',
          max_opening_ply: '24',
          time_controls: 'blitz, rapid',
        },
      }).db,
    );
    expect(readSettings(fresh)).toMatchObject({
      lichess_username: 'alice',
      max_opening_ply: 24,
      time_controls: ['blitz', 'rapid'],
    });
  });

  it('keeps database values once seeded', () => {
    updateSettings(db, { lichess_username: 'bob' });
    seedSettings(db, { lichess_username: 'alice' });
    expect(readSettings(db).lichess_username).toBe('bob');
  });

  it('rejects invalid seed values', () => {
    expect(() =>
      initDatabase(join(tempDir(), 'bad-seed.db'), { settingSeeds: { engine_depth: 'deep' } }),
    ).toThrow(/engine_depth/);
  });

  it('applies a valid partial update', () => {
    const now = new Date('2026-12-06T12:00:00.000Z');
    const updated = updateSettings(db, { mistake_threshold_cp: 90, anki_deck_name: 'Chess' }, now);
    expect(updated).toMatchObject({ mistake_threshold_cp: 90, anki_deck_name: 'Chess' });
    expect(readSettings(db)).toEqual(updated);
    const row = db
      .select()
      .from(settings)
      .all()
      .find((entry) => entry.key === 'anki_deck_name');
    expect(row).toEqual({
      key: 'anki_deck_name',
      valueJson: '"Chess"',
      updatedAt: now.toISOString(),
    });
  });

  it('rejects an invalid field, names it and changes nothing', () => {
    expect(rejectedFields(db, { engine_depth: 0, mistake_threshold_cp: 90 })).toEqual([
      'engine_depth',
    ]);
    expect(readSettings(db)).toEqual(DEFAULTS);
  });

  it('reports every invalid field', () => {
    expect(
      rejectedFields(db, {
        verify_margin_cp: 101,
        habit_repeat_count: 1,
        anki_deck_name: ' ',
      }).sort(),
    ).toEqual(['anki_deck_name', 'habit_repeat_count', 'verify_margin_cp']);
  });

  it('rejects unknown settings', () => {
    expect(rejectedFields(db, { colour: 'blue' })).toEqual(['colour']);
  });

  it('requires the inaccuracy threshold to be below the mistake threshold', () => {
    expect(rejectedFields(db, { inaccuracy_threshold_cp: 60 })).toEqual([
      'inaccuracy_threshold_cp',
    ]);
    expect(rejectedFields(db, { inaccuracy_threshold_cp: 50 })).toEqual([
      'inaccuracy_threshold_cp',
    ]);
  });

  it('requires quick-check depth <= engine depth <= verification depth', () => {
    expect(rejectedFields(db, { engine_depth: 24 })).toEqual(['engine_depth']);
    expect(rejectedFields(db, { quick_check_depth: 20 })).toEqual(['quick_check_depth']);
    expect(updateSettings(db, { engine_depth: 22, quick_check_depth: 22 }).engine_depth).toBe(22);
  });

  it('requires a non-empty list of known time controls', () => {
    expect(rejectedFields(db, { time_controls: [] })).toEqual(['time_controls']);
    expect(rejectedFields(db, { time_controls: ['hyperbullet'] })).toEqual(['time_controls']);
    expect(rejectedFields(db, { time_controls: ['rapid', 'rapid'] })).toEqual(['time_controls']);
    expect(updateSettings(db, { time_controls: ['ultrabullet'] }).time_controls).toEqual([
      'ultrabullet',
    ]);
  });

  it('fills settings missing from the database with defaults when reading', () => {
    db.delete(settings).run();
    expect(readSettings(db)).toEqual(DEFAULTS);
  });

  it('rejects an invalid stored value when reading', () => {
    db.update(settings).set({ valueJson: '0' }).run();
    expect(() => readSettings(db)).toThrow(SettingsValidationError);
  });

  it('accepts only complete, valid settings objects', () => {
    expect(validateSettings(DEFAULTS)).toEqual({ ok: true, value: DEFAULTS });
    expect(validateSettings(null).ok).toBe(false);
  });
});

describe('AppContext', () => {
  it('opens the database, seeds settings and hands out snapshots', () => {
    const dir = tempDir();
    const lines: string[] = [];
    const log = createLogger({
      destination: new Writable({
        write(chunk, _encoding, done) {
          lines.push(String(chunk));
          done();
        },
      }),
    });
    const config = {
      databasePath: join(dir, 'ctx.db'),
      stockfishPath: 'stockfish',
      engineThreads: 1,
      engineHashMb: 128,
      ankiConnectUrl: 'http://localhost:8765',
      lichessApiToken: undefined,
      mastersExplorerUrl: 'https://explorer.lichess.ovh',
      settingSeeds: { chesscom_username: 'carol' },
    };
    const ctx = createAppContext(config, log);
    const snapshot = ctx.settings();
    expect(snapshot.chesscom_username).toBe('carol');
    updateSettings(ctx.db, { mastery_streak: 5 });
    expect(snapshot.mastery_streak).toBe(3);
    expect(ctx.settings().mastery_streak).toBe(5);
    ctx.close();
    expect(ctx.db.$client.open).toBe(false);
    expect(lines).toEqual([]);
  });
});
