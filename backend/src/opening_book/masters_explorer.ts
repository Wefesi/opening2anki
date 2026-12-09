import { eq } from 'drizzle-orm';
import type { Db } from '../db/client.js';
import { openingCache } from '../db/schema.js';
import { normalise } from '../positions.js';
import { type BookMoveInfo, OpeningBookProvider } from './base.js';
import { type MastersClient, mastersResponseSchema } from './masters_client.js';

export interface MastersExplorerOptions {
  db: Db;
  /** HTTP client; share one per process so its rate limit covers all lookups. */
  client: MastersClient;
  /** Setting `min_master_games` from the current settings snapshot. */
  minGames: number;
  /** Clock for `fetched_at`; injectable for tests. */
  now?: () => Date;
}

/**
 * Opening book backed by the Lichess Masters database. Answers are cached per normalised
 * position in `opening_cache` as raw JSON, so a position is fetched only once (also across
 * restarts) and the minimum-games rule is applied on read. Failed lookups are not cached.
 */
export class MastersExplorerProvider extends OpeningBookProvider {
  readonly #db: Db;
  readonly #client: MastersClient;
  readonly #now: () => Date;

  constructor(options: MastersExplorerOptions) {
    super({ minGames: options.minGames });
    this.#db = options.db;
    this.#client = options.client;
    this.#now = options.now ?? (() => new Date());
  }

  protected async loadMoves(fen: string): Promise<BookMoveInfo[]> {
    const key = normalise(fen);
    const cached = this.#db
      .select({ json: openingCache.masterDataJson })
      .from(openingCache)
      .where(eq(openingCache.fen, key))
      .get();
    let json = cached?.json;
    if (json === undefined) {
      json = await this.#client.fetchPosition(key);
      this.#db
        .insert(openingCache)
        .values({ fen: key, masterDataJson: json, fetchedAt: this.#now().toISOString() })
        .onConflictDoNothing({ target: openingCache.fen })
        .run();
    }
    return parseMastersMoves(json);
  }
}

/** Book moves of a stored Masters answer, unfiltered. */
export function parseMastersMoves(json: string): BookMoveInfo[] {
  return mastersResponseSchema.parse(JSON.parse(json)).moves.map((move) => ({
    uci: move.uci,
    san: move.san,
    total: move.white + move.draws + move.black,
    white: move.white,
    draws: move.draws,
    black: move.black,
  }));
}
