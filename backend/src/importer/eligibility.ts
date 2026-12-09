import { DEFAULT_POSITION } from 'chess.js';
import type { TimeControl } from '../settings/schema.js';
import { positionKey } from './opening_names.js';
import type { TimeControlCategory } from './time_control.js';

/** Why a game was not stored, in the order the import checks them. */
export const SKIP_REASONS = [
  'parse_error',
  'unknown_color',
  'variant',
  'custom_start',
  'correspondence',
  'unrated',
  'time_control',
  'too_short',
] as const;
export type SkipReason = (typeof SKIP_REASONS)[number];

/** Fewest own moves a game needs to be analysed; shorter games were aborted or resigned early. */
export const MIN_USER_MOVES = 5;

/** Variant header values that mean standard chess (Lichess writes `From Position` for a FEN start). */
const STANDARD_VARIANTS = new Set(['standard', 'chess', 'from position']);

/** Rules that only need the headers, so they also apply to games whose moves do not parse. */
export function headerSkipReason(headers: Record<string, string>): SkipReason | null {
  const variant = headers.Variant?.trim().toLowerCase();
  if (variant !== undefined && variant !== '' && !STANDARD_VARIANTS.has(variant)) return 'variant';
  const fen = headers.FEN?.trim();
  if (fen !== undefined && fen !== '' && positionKey(fen) !== positionKey(DEFAULT_POSITION)) {
    return 'custom_start';
  }
  if (headers.SetUp?.trim() === '1' && (fen === undefined || fen === '')) return 'custom_start';
  return null;
}

export interface EligibilityInput {
  headers: Record<string, string>;
  category: TimeControlCategory;
  userMoveCount: number;
  /** Present for platform games only; manual imports skip the rated and time-control rules. */
  platform?: { rated: boolean };
}

/**
 * The first failing eligibility rule, or null when the game is analysed: `variant`,
 * `custom_start`, `correspondence`, `unrated` and `time_control` (platform games only),
 * `too_short`.
 */
export function checkEligibility(
  input: EligibilityInput,
  allowedTimeControls: readonly TimeControl[],
): SkipReason | null {
  const fromHeaders = headerSkipReason(input.headers);
  if (fromHeaders !== null) return fromHeaders;
  if (input.category === 'correspondence') return 'correspondence';
  if (input.platform !== undefined) {
    if (!input.platform.rated) return 'unrated';
    if (input.category === 'unknown' || !allowedTimeControls.includes(input.category)) {
      return 'time_control';
    }
  }
  if (input.userMoveCount < MIN_USER_MOVES) return 'too_short';
  return null;
}

/** Number of moves the user made in a game of `plyCount` half-moves from the start position. */
export function userMoveCount(plyCount: number, color: 'white' | 'black'): number {
  return color === 'white' ? Math.ceil(plyCount / 2) : Math.floor(plyCount / 2);
}
