import { z } from 'zod';

/** Time control categories a game can be classified into. */
export const TIME_CONTROLS = ['ultrabullet', 'bullet', 'blitz', 'rapid', 'classical'] as const;
export type TimeControl = (typeof TIME_CONTROLS)[number];

const int = (min: number, max: number) => z.number().int().min(min).max(max);
const username = z.string().trim().max(100);

/**
 * Registry of all user-tunable settings: each field defines the valid range and the default.
 * Cross-field rules are checked separately in {@link validateSettings}.
 */
export const userSettingsSchema = z.strictObject({
  lichess_username: username.default(''),
  chesscom_username: username.default(''),
  mistake_threshold_cp: int(1, 1000).default(50),
  inaccuracy_threshold_cp: int(1, 1000).default(30),
  habit_repeat_count: int(2, 10).default(2),
  mastery_streak: int(1, 10).default(3),
  quick_check_depth: int(1, 40).default(12),
  engine_depth: int(1, 40).default(18),
  verify_depth: int(1, 40).default(22),
  verify_margin_cp: int(0, 100).default(15),
  min_master_games: int(1, 10000).default(10),
  max_opening_ply: int(2, 100).default(30),
  anki_deck_name: z.string().trim().min(1).max(200).default('opening2anki'),
  time_controls: z
    .array(z.enum(TIME_CONTROLS))
    .min(1)
    .refine((list) => new Set(list).size === list.length, 'Time controls must not repeat')
    .default(['rapid', 'classical']),
  initial_sync_games: int(0, 500).default(20),
});

export type UserSettings = z.infer<typeof userSettingsSchema>;
export type SettingKey = keyof UserSettings;

export const SETTING_KEYS = Object.keys(userSettingsSchema.shape) as SettingKey[];

/** Default values of all user settings. */
export function defaultSettings(): UserSettings {
  return userSettingsSchema.parse({});
}

export interface SettingIssue {
  field: string;
  message: string;
}

export type ValidationResult =
  | { ok: true; value: UserSettings }
  | { ok: false; issues: SettingIssue[] };

/** Validates a complete settings object: per-field ranges first, then the cross-field rules. */
export function validateSettings(input: unknown): ValidationResult {
  const parsed = userSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.flatMap((issue) => {
        if (issue.code === 'unrecognized_keys') {
          return issue.keys.map((field) => ({ field, message: 'Unknown setting' }));
        }
        return [{ field: String(issue.path[0] ?? ''), message: issue.message }];
      }),
    };
  }
  const s = parsed.data;
  const issues: SettingIssue[] = [];
  if (s.inaccuracy_threshold_cp >= s.mistake_threshold_cp) {
    issues.push({
      field: 'inaccuracy_threshold_cp',
      message: 'Must be below the mistake threshold',
    });
  }
  if (s.quick_check_depth > s.engine_depth) {
    issues.push({ field: 'quick_check_depth', message: 'Must not exceed the engine depth' });
  }
  if (s.engine_depth > s.verify_depth) {
    issues.push({ field: 'engine_depth', message: 'Must not exceed the verification depth' });
  }
  return issues.length > 0 ? { ok: false, issues } : { ok: true, value: s };
}

/** Converts an environment variable value into the type of the given setting (for seeding). */
export function coerceSeedValue(key: SettingKey, raw: string): unknown {
  const fallback = defaultSettings()[key];
  if (typeof fallback === 'number') {
    const trimmed = raw.trim();
    return trimmed === '' ? Number.NaN : Number(trimmed);
  }
  if (Array.isArray(fallback)) {
    return raw
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part !== '');
  }
  return raw;
}

/** Name of the environment variable that seeds a setting, e.g. `LICHESS_USERNAME`. */
export function seedEnvName(key: SettingKey): string {
  return key.toUpperCase();
}
