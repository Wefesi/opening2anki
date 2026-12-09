import { describe, expect, it } from 'vitest';
import { type BookMoveInfo, OpeningBookProvider } from '../src/opening_book/base.js';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const EMPTY_POSITION = '8/8/8/8/8/8/8/K6k w - - 0 1';

function move(uci: string, san: string, total: number): BookMoveInfo {
  return { uci, san, total, white: total, draws: 0, black: 0 };
}

/** In-memory provider: fixed moves per FEN. */
class DummyProvider extends OpeningBookProvider {
  constructor(
    private readonly data: Record<string, BookMoveInfo[]>,
    minGames = 10,
  ) {
    super({ minGames });
  }

  protected async loadMoves(fen: string): Promise<BookMoveInfo[]> {
    return this.data[fen] ?? [];
  }
}

const book = new DummyProvider({
  [START]: [move('g1f3', 'Nf3', 300), move('e2e4', 'e4', 5000), move('a2a3', 'a3', 4)],
  [EMPTY_POSITION]: [move('a1a2', 'Ka2', 3)],
});

describe('OpeningBookProvider', () => {
  it('returns moves with at least the minimum games, most played first', async () => {
    expect((await book.getBookMoves(START)).map((m) => m.san)).toEqual(['e4', 'Nf3']);
  });

  it('excludes a rare master move', async () => {
    expect(await book.isInBook(START, 'a3')).toBe(false);
    expect(await book.isInBook(START, 'a2a3')).toBe(false);
  });

  it('accepts a book move in SAN or UCI', async () => {
    expect(await book.isInBook(START, 'e4')).toBe(true);
    expect(await book.isInBook(START, 'g1f3')).toBe(true);
    expect(await book.isInBook(START, 'd4')).toBe(false);
  });

  it('has no book moves when every move is below the minimum', async () => {
    expect(await book.getBookMoves(EMPTY_POSITION)).toEqual([]);
  });

  it('counts a move with exactly the minimum as a book move', async () => {
    const exact = new DummyProvider({ [START]: [move('e2e4', 'e4', 10)] }, 10);
    expect(await exact.isInBook(START, 'e4')).toBe(true);
  });
});
