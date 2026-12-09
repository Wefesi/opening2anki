import { createHash } from 'node:crypto';
import type { Db } from '../db/client.js';
import { type GAME_SOURCES, games } from '../db/schema.js';
import type { UserSettings } from '../settings/schema.js';
import {
  checkEligibility,
  headerSkipReason,
  type SkipReason,
  userMoveCount,
} from './eligibility.js';
import {
  type Color,
  determineUserColor,
  extractMetadata,
  type GameMetadata,
  opponentOf,
} from './metadata.js';
import type { OpeningCatalogue } from './opening_names.js';
import { type ParsedGame, type ParseResult, parsePgnFile, parsePgnString } from './pgn_parser.js';
import { categoriseTimeControl, type TimeControlCategory } from './time_control.js';

type GameSource = (typeof GAME_SOURCES)[number];
export type PlatformSource = Exclude<GameSource, 'manual'>;
export type GameRow = typeof games.$inferInsert;

export interface ImportOptions {
  /** Settings snapshot of this import. */
  settings: Pick<
    UserSettings,
    'lichess_username' | 'chesscom_username' | 'time_controls' | 'max_opening_ply'
  >;
  catalogue: OpeningCatalogue;
  /** Explicit colour of the user (CLI flag / upload field); wins over the username match. */
  color?: Color;
  now?: Date;
}

/** A game downloaded by a platform client, with the platform's own metadata. */
export interface PlatformGame {
  source: PlatformSource;
  externalId: string;
  pgn: string;
  /** Category reported by the platform. */
  timeControl: TimeControlCategory;
  rated: boolean;
}

export interface SkippedGame {
  /** Position of the game in the input, starting at 0. */
  index: number;
  reason: SkipReason;
  /** Parser message for `parse_error`. */
  detail?: string;
}

export interface ImportSummary {
  found: number;
  stored: number;
  duplicates: number;
  /** Number of skipped games per reason; reasons without games are left out. */
  skipped: Partial<Record<SkipReason, number>>;
  skippedGames: SkippedGame[];
  /** Database ids of the newly stored games. */
  storedIds: number[];
}

/** Where a game comes from and how it is identified. */
type Origin =
  | { kind: 'manual' }
  | {
      kind: 'platform';
      source: PlatformSource;
      externalId: string;
      timeControl: TimeControlCategory;
      rated: boolean;
    };

type Prepared = { ok: true; row: GameRow } | { ok: false; skipped: SkippedGame };

/**
 * Id of a manually imported game: SHA-256 over its moves (UCI), `White`, `Black` and `Date`,
 * so importing the same file again finds the stored games.
 */
export function manualGameFingerprint(game: ParsedGame): string {
  const moves = game.moves.map((move) => move.lan).join(' ');
  const { White = '', Black = '', Date: date = '' } = game.headers;
  return createHash('sha256').update([moves, White, Black, date].join('\n')).digest('hex');
}

/** The `games` row of an eligible game. */
export function toGameRow(
  game: ParsedGame,
  metadata: GameMetadata,
  color: Color,
  category: TimeControlCategory,
  identity: { source: GameSource; externalId: string },
  now: Date,
): GameRow {
  return {
    externalId: identity.externalId,
    source: identity.source,
    pgn: game.pgn,
    myColor: color,
    result: metadata.result,
    timeControl: category === 'unknown' || category === 'correspondence' ? null : category,
    playedAt: metadata.playedAt,
    importedAt: now.toISOString(),
    eco: metadata.eco,
    openingName: metadata.openingName,
    siteUrl: metadata.siteUrl,
    opponent: opponentOf(metadata, color),
  };
}

function prepare(parsed: ParseResult, origin: Origin, options: ImportOptions, now: Date): Prepared {
  const skip = (reason: SkipReason, detail?: string): Prepared => ({
    ok: false,
    skipped: { index: parsed.game.index, reason, ...(detail === undefined ? {} : { detail }) },
  });
  if (!parsed.ok) {
    return skip(headerSkipReason(parsed.game.headers) ?? 'parse_error', parsed.game.error);
  }
  const game = parsed.game;
  const { settings } = options;
  const metadata = extractMetadata(game, options.catalogue, settings.max_opening_ply);
  const color = determineUserColor(
    metadata,
    [settings.lichess_username, settings.chesscom_username],
    options.color,
  );
  if (color === null) return skip('unknown_color');
  const category =
    origin.kind === 'platform'
      ? origin.timeControl
      : categoriseTimeControl(game.headers.TimeControl);
  const reason = checkEligibility(
    {
      headers: game.headers,
      category,
      userMoveCount: userMoveCount(game.moves.length, color),
      ...(origin.kind === 'platform' ? { platform: { rated: origin.rated } } : {}),
    },
    settings.time_controls,
  );
  if (reason !== null) return skip(reason);
  const identity =
    origin.kind === 'platform'
      ? { source: origin.source, externalId: origin.externalId }
      : { source: 'manual' as const, externalId: manualGameFingerprint(game) };
  return { ok: true, row: toGameRow(game, metadata, color, category, identity, now) };
}

/**
 * Inserts the rows in one transaction; a row whose platform and external id already exist is
 * counted as a duplicate and left unchanged.
 */
export function saveGames(db: Db, rows: readonly GameRow[]) {
  return db.transaction((tx) => {
    const storedIds: number[] = [];
    let duplicates = 0;
    for (const row of rows) {
      const inserted = tx
        .insert(games)
        .values(row)
        .onConflictDoNothing({ target: [games.externalId, games.source] })
        .returning({ id: games.id })
        .all();
      if (inserted[0] === undefined) duplicates++;
      else storedIds.push(inserted[0].id);
    }
    return { storedIds, duplicates };
  });
}

function importParsed(
  db: Db,
  items: readonly { parsed: ParseResult; origin: Origin }[],
  options: ImportOptions,
): ImportSummary {
  const now = options.now ?? new Date();
  const rows: GameRow[] = [];
  const skippedGames: SkippedGame[] = [];
  for (const { parsed, origin } of items) {
    const prepared = prepare(parsed, origin, options, now);
    if (prepared.ok) rows.push(prepared.row);
    else skippedGames.push(prepared.skipped);
  }
  const { storedIds, duplicates } = saveGames(db, rows);
  const skipped: Partial<Record<SkipReason, number>> = {};
  for (const { reason } of skippedGames) skipped[reason] = (skipped[reason] ?? 0) + 1;
  return {
    found: items.length,
    stored: storedIds.length,
    duplicates,
    skipped,
    skippedGames,
    storedIds,
  };
}

/** Imports every game of a PGN text as manual games. */
export function importPgnString(db: Db, text: string, options: ImportOptions): ImportSummary {
  const origin: Origin = { kind: 'manual' };
  return importParsed(
    db,
    parsePgnString(text).map((parsed) => ({ parsed, origin })),
    options,
  );
}

/** Imports every game of a PGN file (UTF-8 with Windows-1252 fallback) as manual games. */
export function importPgnFile(db: Db, path: string, options: ImportOptions): ImportSummary {
  const origin: Origin = { kind: 'manual' };
  return importParsed(
    db,
    parsePgnFile(path).map((parsed) => ({ parsed, origin })),
    options,
  );
}

/**
 * Imports games downloaded from a platform; each game's PGN holds one game. Skipped game
 * indexes refer to the position in `platformGames`.
 */
export function importPlatformGames(
  db: Db,
  platformGames: readonly PlatformGame[],
  options: ImportOptions,
): ImportSummary {
  const items = platformGames.map((game, index) => {
    const parsed = parsePgnString(game.pgn)[0] ?? {
      ok: false as const,
      game: { index, pgn: game.pgn, headers: {}, error: 'No game in PGN' },
    };
    parsed.game.index = index;
    const origin: Origin = {
      kind: 'platform',
      source: game.source,
      externalId: game.externalId,
      timeControl: game.timeControl,
      rated: game.rated,
    };
    return { parsed, origin };
  });
  return importParsed(db, items, options);
}
