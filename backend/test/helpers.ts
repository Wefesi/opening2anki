import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach } from 'vitest';
import { closeDatabase, type Db } from '../src/db/client.js';
import { DEFAULT_MIGRATIONS_FOLDER } from '../src/db/migrate.js';
import type { games } from '../src/db/schema.js';

const created: string[] = [];
const openDbs: Db[] = [];

afterEach(() => {
  for (const db of openDbs.splice(0)) {
    if (db.$client.open) closeDatabase(db);
  }
  for (const dir of created.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A fresh temporary folder, removed after the test. */
export function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'o2a-test-'));
  created.push(dir);
  return dir;
}

/** Registers a database to be closed after the test (needed before removing its folder). */
export function track(db: Db): Db {
  openDbs.push(db);
  return db;
}

/**
 * A copy of the shipped migrations plus one extra migration with the given SQL, as a later
 * app version would ship it.
 */
export function migrationsWithExtra(sql: string, tag = '9999_test_extra'): string {
  const folder = join(tempDir(), 'drizzle');
  mkdirSync(folder, { recursive: true });
  cpSync(DEFAULT_MIGRATIONS_FOLDER, folder, { recursive: true });
  const journalPath = join(folder, 'meta', '_journal.json');
  const journal = JSON.parse(readFileSync(journalPath, 'utf8')) as {
    entries: { idx: number; when: number; tag: string; version: string; breakpoints: boolean }[];
  };
  const last = journal.entries.at(-1);
  journal.entries.push({
    idx: journal.entries.length,
    when: (last?.when ?? 0) + 1000,
    tag,
    version: last?.version ?? '6',
    breakpoints: true,
  });
  writeFileSync(journalPath, JSON.stringify(journal));
  writeFileSync(join(folder, `${tag}.sql`), sql);
  return folder;
}

/** Path of a PGN test fixture in `test/fixtures/pgn`. */
export function fixture(name: string): string {
  return join(import.meta.dirname, 'fixtures', 'pgn', name);
}

export function sampleGame(overrides: Partial<typeof games.$inferInsert> = {}) {
  return {
    externalId: 'abc123',
    source: 'lichess',
    pgn: '1. e4 e5 *',
    myColor: 'white',
    result: '*',
    importedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  } satisfies typeof games.$inferInsert;
}
