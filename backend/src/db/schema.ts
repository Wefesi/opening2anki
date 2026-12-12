import { sql } from 'drizzle-orm';
import {
  type AnySQLiteColumn,
  check,
  integer,
  sqliteTable,
  text,
  unique,
} from 'drizzle-orm/sqlite-core';

/**
 * Single schema definition of the opening2anki database. Every change here needs a drizzle-kit
 * migration (`npx drizzle-kit generate --config backend/drizzle.config.ts`) and an updated
 * `docs/db_schema.md`. Timestamps are ISO-8601 UTC text.
 */

export const GAME_SOURCES = ['lichess', 'chesscom', 'manual'] as const;
export const COLORS = ['white', 'black'] as const;
export const OPENING_OUTCOMES = ['bad_deviation', 'no_mistake', 'no_user_moves'] as const;
export const THEORY_EXIT_SIDES = ['user', 'opponent'] as const;
export const CARD_TRIGGERS = ['mistake', 'habit'] as const;
export const CARD_TYPES = ['opening_deviation'] as const;
export const REFERENCE_SOURCES = ['book', 'engine'] as const;
export const SYNC_SOURCES = ['lichess', 'chesscom'] as const;

/** SQL list for a CHECK constraint, e.g. `('a', 'b')`; values are compile-time constants. */
function inList(values: readonly string[]) {
  return sql.raw(`(${values.map((value) => `'${value}'`).join(', ')})`);
}

export const games = sqliteTable(
  'games',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    externalId: text('external_id').notNull(),
    source: text('source', { enum: GAME_SOURCES }).notNull(),
    pgn: text('pgn').notNull(),
    myColor: text('my_color', { enum: COLORS }).notNull(),
    result: text('result').notNull(),
    timeControl: text('time_control'),
    playedAt: text('played_at'),
    importedAt: text('imported_at').notNull(),
    processed: integer('processed', { mode: 'boolean' }).notNull().default(false),
    processedAt: text('processed_at'),
    eco: text('eco'),
    openingName: text('opening_name'),
    siteUrl: text('site_url'),
    opponent: text('opponent'),
    openingOutcome: text('opening_outcome', { enum: OPENING_OUTCOMES }),
    theoryExitPly: integer('theory_exit_ply'),
    theoryExitBy: text('theory_exit_by', { enum: THEORY_EXIT_SIDES }),
    mistakePly: integer('mistake_ply'),
    trigger: text('trigger', { enum: CARD_TRIGGERS }),
    analysisMs: integer('analysis_ms'),
    cardMappingId: integer('card_mapping_id').references((): AnySQLiteColumn => cardMapping.id, {
      onDelete: 'set null',
    }),
    lastError: text('last_error'),
  },
  (table) => [
    unique('games_external_id_source_unique').on(table.externalId, table.source),
    check('games_source_check', sql`${table.source} IN ${inList(GAME_SOURCES)}`),
    check('games_my_color_check', sql`${table.myColor} IN ${inList(COLORS)}`),
    check(
      'games_opening_outcome_check',
      sql`${table.openingOutcome} IS NULL OR ${table.openingOutcome} IN ${inList(OPENING_OUTCOMES)}`,
    ),
    check(
      'games_unprocessed_without_outcome_check',
      sql`${table.processed} = 1 OR ${table.openingOutcome} IS NULL`,
    ),
    check(
      'games_theory_exit_by_check',
      sql`${table.theoryExitBy} IS NULL OR ${table.theoryExitBy} IN ${inList(THEORY_EXIT_SIDES)}`,
    ),
    check(
      'games_trigger_check',
      sql`${table.trigger} IS NULL OR ${table.trigger} IN ${inList(CARD_TRIGGERS)}`,
    ),
  ],
);

export const cardMapping = sqliteTable(
  'card_mapping',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardHash: text('card_hash').notNull().unique(),
    cardType: text('card_type', { enum: CARD_TYPES }).notNull().default('opening_deviation'),
    /** NULL while the card is pending upload to Anki. */
    ankiNoteId: integer('anki_note_id'),
    sourceGameId: integer('source_game_id').references((): AnySQLiteColumn => games.id, {
      onDelete: 'set null',
    }),
    fen: text('fen').notNull(),
    correctMove: text('correct_move').notNull(),
    playedMove: text('played_move').notNull(),
    deviationPly: integer('deviation_ply').notNull(),
    centipawnLoss: integer('centipawn_loss'),
    evalBeforeCp: integer('eval_before_cp'),
    evalAfterCp: integer('eval_after_cp'),
    masterStatsJson: text('master_stats_json'),
    referenceSource: text('reference_source', { enum: REFERENCE_SOURCES }).notNull(),
    trigger: text('trigger', { enum: CARD_TRIGGERS }).notNull(),
    alsoFineJson: text('also_fine_json'),
    createdAt: text('created_at').notNull(),
    lastSyncedAt: text('last_synced_at'),
  },
  (table) => [
    check('card_mapping_card_type_check', sql`${table.cardType} IN ${inList(CARD_TYPES)}`),
    check(
      'card_mapping_reference_source_check',
      sql`${table.referenceSource} IN ${inList(REFERENCE_SOURCES)}`,
    ),
    check('card_mapping_trigger_check', sql`${table.trigger} IN ${inList(CARD_TRIGGERS)}`),
  ],
);

export const syncState = sqliteTable(
  'sync_state',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    source: text('source', { enum: SYNC_SOURCES }).notNull(),
    username: text('username').notNull(),
    lastSyncedAt: text('last_synced_at'),
    lastGameExternalId: text('last_game_external_id'),
  },
  (table) => [
    unique('sync_state_source_username_unique').on(table.source, table.username),
    check('sync_state_source_check', sql`${table.source} IN ${inList(SYNC_SOURCES)}`),
  ],
);

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  valueJson: text('value_json').notNull(),
  updatedAt: text('updated_at').notNull(),
});

/** Masters database answers per normalised position (raw JSON); filtered on read. */
export const openingCache = sqliteTable('opening_cache', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fen: text('fen').notNull().unique(),
  masterDataJson: text('master_data_json').notNull(),
  fetchedAt: text('fetched_at').notNull(),
});

/**
 * Stockfish search results per normalised position, depth and searched moves (`moves_key`:
 * sorted UCI list of the `searchmoves`, or `*<n>` for an unrestricted search with n lines).
 */
export const engineCache = sqliteTable(
  'engine_cache',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    fen: text('fen').notNull(),
    depth: integer('depth').notNull(),
    movesKey: text('moves_key').notNull(),
    resultJson: text('result_json').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    unique('engine_cache_fen_depth_moves_key_unique').on(table.fen, table.depth, table.movesKey),
  ],
);
