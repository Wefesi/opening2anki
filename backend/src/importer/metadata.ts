import type { COLORS } from '../db/schema.js';
import type { OpeningCatalogue } from './opening_names.js';
import type { ParsedGame } from './pgn_parser.js';

export type Color = (typeof COLORS)[number];

/** What the importer reads from a parsed game, independent of who the user is. */
export interface GameMetadata {
  white: string | null;
  black: string | null;
  result: string;
  /** ISO-8601 UTC timestamp; midnight UTC when only the date is known. */
  playedAt: string | null;
  siteUrl: string | null;
  /** `TimeControl` header as written, e.g. `600+5`. */
  timeControlRaw: string | null;
  eco: string | null;
  openingName: string;
}

const RESULTS = new Set(['1-0', '0-1', '1/2-1/2', '*']);

/** A header value, or null when missing or a PGN placeholder (`?`, `????.??.??`, `-`). */
function header(headers: Record<string, string>, key: string): string | null {
  const value = headers[key]?.trim();
  if (value === undefined || value === '' || /^[?.-]+$/.test(value)) return null;
  return value;
}

function isoTimestamp(date: string | null, time: string | null): string | null {
  const day = date === null ? null : /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(date);
  if (!day) return null;
  const clock = time === null ? null : /^(\d{2}):(\d{2}):(\d{2})$/.exec(time);
  const iso = `${day[1]}-${day[2]}-${day[3]}T${clock ? `${clock[1]}:${clock[2]}:${clock[3]}` : '00:00:00'}.000Z`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

function url(value: string | null): string | null {
  return value !== null && /^https?:\/\//i.test(value) ? value : null;
}

/**
 * Reads players, result, played time, game link and raw time control from the headers and
 * names the opening from the moves (platform `Opening`/`ECO` headers are ignored).
 */
export function extractMetadata(
  game: ParsedGame,
  catalogue: OpeningCatalogue,
  maxOpeningPly: number,
): GameMetadata {
  const { headers } = game;
  const result = header(headers, 'Result') ?? '*';
  const opening = catalogue.classify(
    game.moves.map((move) => move.after),
    maxOpeningPly,
  );
  return {
    white: header(headers, 'White'),
    black: header(headers, 'Black'),
    result: RESULTS.has(result) ? result : '*',
    playedAt:
      isoTimestamp(header(headers, 'UTCDate'), header(headers, 'UTCTime')) ??
      isoTimestamp(header(headers, 'Date'), null),
    siteUrl: url(header(headers, 'Site')) ?? url(header(headers, 'Link')),
    timeControlRaw: headers.TimeControl?.trim() || null,
    eco: opening.eco,
    openingName: opening.name,
  };
}

/**
 * The user's colour: an explicitly supplied colour wins; otherwise the `White`/`Black` header
 * that matches one of the configured usernames (case-insensitive). Null when neither applies.
 */
export function determineUserColor(
  players: Pick<GameMetadata, 'white' | 'black'>,
  usernames: readonly string[],
  explicitColor?: Color,
): Color | null {
  if (explicitColor !== undefined) return explicitColor;
  const names = new Set(
    usernames.map((name) => name.trim().toLowerCase()).filter((name) => name !== ''),
  );
  if (players.white !== null && names.has(players.white.toLowerCase())) return 'white';
  if (players.black !== null && names.has(players.black.toLowerCase())) return 'black';
  return null;
}

/** The other player's name from the user's point of view. */
export function opponentOf(players: Pick<GameMetadata, 'white' | 'black'>, color: Color) {
  return color === 'white' ? players.black : players.white;
}
