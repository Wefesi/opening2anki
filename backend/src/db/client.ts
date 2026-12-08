import Database from 'better-sqlite3';
import { type BetterSQLite3Database, drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema.js';

export type Db = BetterSQLite3Database<typeof schema> & { $client: Database.Database };

/**
 * Opens a SQLite connection with foreign keys enforced and WAL journaling (the dashboard reads
 * while a sync writes) and wraps it in Drizzle. better-sqlite3 is synchronous: never await
 * engine or network work inside a transaction.
 */
export function openDatabase(path: string): Db {
  const sqlite = new Database(path);
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('journal_mode = WAL');
  return drizzle(sqlite, { schema });
}

/** Closes the underlying SQLite connection. */
export function closeDatabase(db: Db): void {
  db.$client.close();
}
