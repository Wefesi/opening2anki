/** One move played in a position of an opening book, with its game statistics. */
export interface BookMoveInfo {
  /** Move in UCI notation, e.g. `e2e4`. */
  uci: string;
  /** Move in SAN, e.g. `e4`. */
  san: string;
  /** Number of games with this move. */
  total: number;
  white: number;
  draws: number;
  black: number;
}

/** A lookup could not be answered (service unreachable, rate limited, invalid answer). */
export class OpeningBookUnavailable extends Error {
  override name = 'OpeningBookUnavailable';
}

export interface OpeningBookOptions {
  /** Minimum number of games for a move to count as a book move (setting `min_master_games`). */
  minGames: number;
}

/**
 * Source of opening theory. Subclasses return every move known in a position; this base applies
 * the minimum-games rule, so all providers share the same book-move definition. A failed lookup
 * rejects with {@link OpeningBookUnavailable} and is never reported as "no book moves".
 */
export abstract class OpeningBookProvider {
  readonly minGames: number;

  constructor(options: OpeningBookOptions) {
    this.minGames = options.minGames;
  }

  /** All moves the source knows in the position, unfiltered. */
  protected abstract loadMoves(fen: string): Promise<BookMoveInfo[]>;

  /** Book moves of the position: moves played in at least `minGames` games, most played first. */
  async getBookMoves(fen: string): Promise<BookMoveInfo[]> {
    const moves = await this.loadMoves(fen);
    return moves.filter((move) => move.total >= this.minGames).sort((a, b) => b.total - a.total);
  }

  /** Whether the move (UCI or SAN) is a book move in the position. */
  async isInBook(fen: string, move: string): Promise<boolean> {
    const moves = await this.getBookMoves(fen);
    return moves.some((book) => book.uci === move || book.san === move);
  }
}
