import type { Db } from '../db/client.js';
import { settings } from '../db/schema.js';
import {
  coerceSeedValue,
  defaultSettings,
  SETTING_KEYS,
  type SettingIssue,
  type SettingKey,
  type UserSettings,
  validateSettings,
} from './schema.js';

export class SettingsValidationError extends Error {
  override name = 'SettingsValidationError';

  constructor(readonly issues: SettingIssue[]) {
    super(
      `Invalid settings: ${issues.map((issue) => `${issue.field}: ${issue.message}`).join('; ')}`,
    );
  }
}

function storedValues(db: Db): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const row of db.select().from(settings).all()) {
    if ((SETTING_KEYS as string[]).includes(row.key)) values[row.key] = JSON.parse(row.valueJson);
  }
  return values;
}

/**
 * Reads all user settings as one snapshot; keys missing in the database get their default.
 * Callers pass the snapshot on (e.g. one per processing run) instead of re-reading globally.
 */
export function readSettings(db: Db): UserSettings {
  const result = validateSettings({ ...defaultSettings(), ...storedValues(db) });
  if (!result.ok) throw new SettingsValidationError(result.issues);
  return result.value;
}

function writeValues(db: Db, values: Partial<UserSettings>, now: string): void {
  for (const [key, value] of Object.entries(values)) {
    const valueJson = JSON.stringify(value);
    db.insert(settings)
      .values({ key, valueJson, updatedAt: now })
      .onConflictDoUpdate({ target: settings.key, set: { valueJson, updatedAt: now } })
      .run();
  }
}

/**
 * Applies a partial update after validating the complete result, including the cross-field
 * rules. On any invalid field nothing is written and every invalid field is reported.
 */
export function updateSettings(
  db: Db,
  patch: Record<string, unknown>,
  now: Date = new Date(),
): UserSettings {
  return db.transaction(() => {
    const result = validateSettings({ ...readSettings(db), ...patch });
    if (!result.ok) throw new SettingsValidationError(result.issues);
    const changed = Object.fromEntries(
      Object.keys(patch).map((key) => [key, result.value[key as SettingKey]]),
    ) as Partial<UserSettings>;
    writeValues(db, changed, now.toISOString());
    return result.value;
  });
}

/**
 * Stores every setting that is not in the database yet: from the same-named environment
 * variable (e.g. `LICHESS_USERNAME`) if given, otherwise the default. Existing values are kept,
 * so the database is authoritative after the first start.
 */
export function seedSettings(
  db: Db,
  seeds: Record<string, string>,
  now: Date = new Date(),
): UserSettings {
  return db.transaction(() => {
    const stored = storedValues(db);
    const missing = SETTING_KEYS.filter((key) => !(key in stored));
    const seeded: Record<string, unknown> = {};
    for (const key of missing) {
      const raw = seeds[key];
      if (raw !== undefined) seeded[key] = coerceSeedValue(key, raw);
    }
    const result = validateSettings({ ...defaultSettings(), ...stored, ...seeded });
    if (!result.ok) throw new SettingsValidationError(result.issues);
    const toWrite = Object.fromEntries(
      missing.map((key) => [key, result.value[key]]),
    ) as Partial<UserSettings>;
    writeValues(db, toWrite, now.toISOString());
    return result.value;
  });
}
