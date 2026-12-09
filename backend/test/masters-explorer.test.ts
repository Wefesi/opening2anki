import { join } from 'node:path';
import { Chess } from 'chess.js';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Db } from '../src/db/client.js';
import { initDatabase } from '../src/db/migrate.js';
import { openingCache } from '../src/db/schema.js';
import { OpeningBookUnavailable } from '../src/opening_book/base.js';
import { MastersClient } from '../src/opening_book/masters_client.js';
import {
  MastersExplorerProvider,
  parseMastersMoves,
} from '../src/opening_book/masters_explorer.js';
import { tempDir, track } from './helpers.js';

const BASE = 'http://explorer.test';
const START = new Chess().fen();
const START_KEY = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

/** Masters-like answer for the start position: e4 in 5000 games, d4 in 30, a3 in 4. */
const START_BODY = {
  white: 2000,
  draws: 2000,
  black: 1034,
  moves: [
    { uci: 'e2e4', san: 'e4', white: 2000, draws: 2000, black: 1000 },
    { uci: 'd2d4', san: 'd4', white: 0, draws: 0, black: 30 },
    { uci: 'a2a3', san: 'a3', white: 0, draws: 0, black: 4 },
  ],
};

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

let requestCount: number;
let db: Db;
let dbPath: string;

beforeEach(() => {
  requestCount = 0;
  dbPath = join(tempDir(), 'book.db');
  db = track(initDatabase(dbPath).db);
  server.use(
    http.get(`${BASE}/masters`, () => {
      requestCount++;
      return HttpResponse.json(START_BODY);
    }),
  );
});

const noSleep = async () => {};

function provider(minGames = 10, database: Db = db): MastersExplorerProvider {
  return new MastersExplorerProvider({
    db: database,
    client: new MastersClient({ baseUrl: BASE, sleep: noSleep, minIntervalMs: 0 }),
    minGames,
    now: () => new Date('2026-12-09T10:00:00.000Z'),
  });
}

describe('MastersExplorerProvider', () => {
  it('returns the book moves of the start position with their statistics', async () => {
    const moves = await provider().getBookMoves(START);
    expect(moves).toEqual([
      { uci: 'e2e4', san: 'e4', total: 5000, white: 2000, draws: 2000, black: 1000 },
      { uci: 'd2d4', san: 'd4', total: 30, white: 0, draws: 0, black: 30 },
    ]);
  });

  it('makes one request on a cache miss and stores the raw answer under the normalised FEN', async () => {
    await provider().getBookMoves(START);
    expect(requestCount).toBe(1);
    const rows = db.select().from(openingCache).all();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.fen).toBe(START_KEY);
    expect(JSON.parse(rows[0]?.masterDataJson ?? '')).toEqual(START_BODY);
    expect(rows[0]?.fetchedAt).toBe('2026-12-09T10:00:00.000Z');
  });

  it('makes no request on a cache hit', async () => {
    const book = provider();
    await book.getBookMoves(START);
    await book.isInBook(START, 'e4');
    expect(requestCount).toBe(1);
  });

  it('makes no request for a cached position with other move counters', async () => {
    const book = provider();
    await book.getBookMoves(START);
    const later = await book.getBookMoves(`${START_KEY} 7 12`);
    expect(later.map((m) => m.san)).toEqual(['e4', 'd4']);
    expect(requestCount).toBe(1);
  });

  it('makes no request with a new provider instance or after a restart', async () => {
    await provider().getBookMoves(START);
    await provider().getBookMoves(START);
    db.$client.close();
    const reopened = track(initDatabase(dbPath).db);
    await provider(10, reopened).getBookMoves(START);
    expect(requestCount).toBe(1);
  });

  it('filters by a changed minimum without a request', async () => {
    await provider(10).getBookMoves(START);
    const strict = await provider(50).getBookMoves(START);
    expect(strict.map((m) => m.san)).toEqual(['e4']);
    expect(await provider(50).isInBook(START, 'd4')).toBe(false);
    expect(requestCount).toBe(1);
  });

  it('excludes a rare master move', async () => {
    expect(await provider().isInBook(START, 'a3')).toBe(false);
    expect(await provider().isInBook(START, 'e2e4')).toBe(true);
  });

  it('reports a failed lookup as an error and caches nothing', async () => {
    server.use(
      http.get(`${BASE}/masters`, () => {
        requestCount++;
        return new HttpResponse(null, { status: 503 });
      }),
    );
    await expect(provider().getBookMoves(START)).rejects.toThrow(OpeningBookUnavailable);
    expect(requestCount).toBe(3);
    expect(db.select().from(openingCache).all()).toEqual([]);
  });

  it('rejects an invalid FEN without a request', async () => {
    await expect(provider().getBookMoves('not a fen')).rejects.toThrow();
    expect(requestCount).toBe(0);
  });
});

describe('parseMastersMoves', () => {
  it('sums the result counts into the game total', () => {
    expect(parseMastersMoves(JSON.stringify(START_BODY))[2]).toEqual({
      uci: 'a2a3',
      san: 'a3',
      total: 4,
      white: 0,
      draws: 0,
      black: 4,
    });
  });
});
