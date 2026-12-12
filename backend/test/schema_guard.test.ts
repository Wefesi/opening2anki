import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { is } from 'drizzle-orm';
import { getTableConfig, SQLiteTable } from 'drizzle-orm/sqlite-core';
import { describe, expect, it } from 'vitest';
import { initDatabase, MIGRATIONS_TABLE } from '../src/db/migrate.js';
import * as schema from '../src/db/schema.js';
import { tempDir, track } from './helpers.js';

interface ColumnInfo {
  name: string;
  type: string;
  notnull: number;
  pk: number;
}

const tables = Object.values(schema as Record<string, unknown>)
  .filter((value): value is SQLiteTable => is(value, SQLiteTable))
  .map((table) => getTableConfig(table));

/** Column names per table from `## <table>` sections and `| <column> |` rows of the docs. */
function documentedColumns(markdown: string): Map<string, Set<string>> {
  const result = new Map<string, Set<string>>();
  let current: Set<string> | undefined;
  for (const line of markdown.split(/\r?\n/)) {
    const heading = /^##\s+`?([a-z_]+)`?\s*$/.exec(line);
    if (heading?.[1] !== undefined) {
      current = new Set();
      result.set(heading[1], current);
      continue;
    }
    if (line.startsWith('## ')) current = undefined;
    const row = /^\|\s*`?([a-z_]+)`?\s*\|/.exec(line);
    if (current !== undefined && row?.[1] !== undefined) current.add(row[1]);
  }
  return result;
}

describe('schema guards', () => {
  it('finds all core tables in the Drizzle schema', () => {
    expect(tables.map((table) => table.name).sort()).toEqual([
      'card_mapping',
      'engine_cache',
      'games',
      'opening_cache',
      'settings',
      'sync_state',
    ]);
  });

  it('migrating an empty database yields exactly the Drizzle schema', () => {
    const db = track(initDatabase(join(tempDir(), 'guard.db')).db);
    const migrated = (
      db.$client
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> ?",
        )
        .all(MIGRATIONS_TABLE) as { name: string }[]
    ).map((row) => row.name);
    expect(migrated.sort()).toEqual(tables.map((table) => table.name).sort());

    for (const table of tables) {
      const actual = (db.$client.pragma(`table_info(${table.name})`) as ColumnInfo[]).map((c) => ({
        name: c.name,
        type: c.type.toLowerCase(),
        notNull: c.notnull === 1 || c.pk === 1,
      }));
      const expected = table.columns.map((column) => ({
        name: column.name,
        type: column.getSQLType().toLowerCase(),
        notNull: column.notNull || column.primary,
      }));
      const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
      expect(actual.sort(byName), table.name).toEqual(expected.sort(byName));
    }
  });

  it('documents every table and column in docs/db_schema.md', () => {
    const docs = documentedColumns(
      readFileSync(resolve(import.meta.dirname, '..', '..', 'docs', 'db_schema.md'), 'utf8'),
    );
    for (const table of tables) {
      const documented = docs.get(table.name);
      expect(documented, `table ${table.name} is not documented`).toBeDefined();
      const missing = table.columns.map((c) => c.name).filter((name) => !documented?.has(name));
      expect(missing, `undocumented columns in ${table.name}`).toEqual([]);
    }
  });

  it('parses table sections and column rows', () => {
    const docs = documentedColumns(
      '## t\n\n| Column | Type |\n| --- | --- |\n| a_b | TEXT |\n## Other notes\n| x | y |',
    );
    expect([...(docs.get('t') ?? [])]).toEqual(['a_b']);
    expect(docs.size).toBe(1);
  });
});
