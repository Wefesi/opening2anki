import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { closeDatabase } from '../src/db/client.js';
import { DEFAULT_MIGRATIONS_FOLDER, initDatabase, MigrationError } from '../src/db/migrate.js';
import { games, settings } from '../src/db/schema.js';
import { migrationsWithExtra, sampleGame, tempDir, track } from './helpers.js';

const NOW = new Date('2026-12-06T12:00:00.000Z');

/** Tag of the newest shipped migration, the one a backup is named after. */
const LATEST_TAG = (
  JSON.parse(readFileSync(join(DEFAULT_MIGRATIONS_FOLDER, 'meta', '_journal.json'), 'utf8')) as {
    entries: { tag: string }[];
  }
).entries.at(-1)?.tag;

function tableNames(db: ReturnType<typeof initDatabase>['db']): string[] {
  return (
    db.$client
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all() as { name: string }[]
  ).map((row) => row.name);
}

function columnNames(db: ReturnType<typeof initDatabase>['db'], table: string): string[] {
  return (db.$client.pragma(`table_info(${table})`) as { name: string }[]).map((c) => c.name);
}

function backups(dir: string): string[] {
  return readdirSync(dir).filter((name) => name.includes('.bak-'));
}

describe('initDatabase', () => {
  it('creates the file with all tables and default settings on first start', () => {
    const dir = tempDir();
    const path = join(dir, 'nested', 'opening2anki.db');
    const { db, backupPath } = initDatabase(path, { now: NOW });
    track(db);
    expect(existsSync(path)).toBe(true);
    expect(backupPath).toBeUndefined();
    expect(tableNames(db)).toEqual(
      expect.arrayContaining([
        '__drizzle_migrations',
        'card_mapping',
        'games',
        'settings',
        'sync_state',
      ]),
    );
    expect(db.select().from(settings).all().length).toBeGreaterThan(0);
    expect(backups(join(dir, 'nested'))).toEqual([]);
  });

  it('changes nothing and creates no backup on a second start', () => {
    const dir = tempDir();
    const path = join(dir, 'opening2anki.db');
    const first = initDatabase(path, { now: NOW });
    first.db.insert(games).values(sampleGame()).run();
    const settingsBefore = first.db.select().from(settings).all();
    closeDatabase(first.db);

    const second = initDatabase(path, { now: new Date('2026-12-07T12:00:00.000Z') });
    track(second.db);
    expect(second.backupPath).toBeUndefined();
    expect(backups(dir)).toEqual([]);
    expect(second.db.select().from(games).all()).toHaveLength(1);
    expect(second.db.select().from(settings).all()).toEqual(settingsBefore);
  });

  it('upgrades an older database, keeps its data and creates a backup', () => {
    const dir = tempDir();
    const path = join(dir, 'opening2anki.db');
    const old = initDatabase(path, { now: NOW });
    old.db.insert(games).values(sampleGame()).run();
    closeDatabase(old.db);

    const migrationsFolder = migrationsWithExtra('ALTER TABLE `games` ADD `test_extra` text;');
    const upgraded = initDatabase(path, { migrationsFolder, now: NOW });
    track(upgraded.db);

    expect(columnNames(upgraded.db, 'games')).toContain('test_extra');
    expect(upgraded.db.select().from(games).all()).toHaveLength(1);
    expect(upgraded.backupPath).toBe(`${path}.bak-${LATEST_TAG}-20261206T120000Z`);
    expect(existsSync(upgraded.backupPath ?? '')).toBe(true);

    const backup = track(initDatabase(upgraded.backupPath ?? '', { now: NOW }).db);
    expect(backup.select().from(games).all()).toHaveLength(1);
  });

  it('stops with an error naming the backup when a migration fails, leaving the schema as it was', () => {
    const dir = tempDir();
    const path = join(dir, 'opening2anki.db');
    closeDatabase(initDatabase(path, { now: NOW }).db);

    const migrationsFolder = migrationsWithExtra(
      'ALTER TABLE `games` ADD `test_extra` text;\n--> statement-breakpoint\nALTER TABLE `missing_table` ADD `x` text;',
    );
    let error: unknown;
    try {
      initDatabase(path, { migrationsFolder, now: NOW });
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(MigrationError);
    const backupPath = `${path}.bak-${LATEST_TAG}-20261206T120000Z`;
    expect((error as MigrationError).backupPath).toBe(backupPath);
    expect((error as Error).message).toContain(backupPath);
    expect(existsSync(backupPath)).toBe(true);

    const reopened = track(initDatabase(path, { now: NOW }).db);
    expect(columnNames(reopened, 'games')).not.toContain('test_extra');
  });

  it('reports a failing migration on a new database without a backup', () => {
    const migrationsFolder = migrationsWithExtra('THIS IS NOT SQL;');
    expect(() => initDatabase(join(tempDir(), 'new.db'), { migrationsFolder })).toThrow(
      /Database upgrade failed/,
    );
  });
});
