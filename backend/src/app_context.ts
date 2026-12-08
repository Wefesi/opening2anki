import type { BootstrapSettings } from './config.js';
import { closeDatabase, type Db } from './db/client.js';
import { initDatabase } from './db/migrate.js';
import type { Logger } from './logger.js';
import type { UserSettings } from './settings/schema.js';
import { readSettings } from './settings/store.js';

/**
 * Everything a request, CLI command or processing run needs, created once at start and passed
 * in explicitly. No module-level singletons, so a later multi-user version can thread a user
 * through the same parameters.
 */
export interface AppContext {
  config: BootstrapSettings;
  db: Db;
  log: Logger;
  /** Current user settings as a snapshot; take one per run and pass it on. */
  settings(): UserSettings;
  close(): void;
}

export function createAppContext(config: BootstrapSettings, log: Logger): AppContext {
  const { db, backupPath } = initDatabase(config.databasePath, {
    settingSeeds: config.settingSeeds,
  });
  if (backupPath !== undefined) log.info({ backupPath }, 'Database upgraded, backup created');
  return {
    config,
    db,
    log,
    settings: () => readSettings(db),
    close: () => closeDatabase(db),
  };
}
