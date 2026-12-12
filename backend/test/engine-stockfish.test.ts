import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { EngineAnalyzer } from '../src/analysis/engine_analyzer.js';
import { centipawnLoss, MATE_SCORE_CP } from '../src/analysis/uci.js';
import { initDatabase } from '../src/db/migrate.js';
import { describeEngine, isAlive, stockfishAnalyzer } from './engine_helpers.js';
import { tempDir, track } from './helpers.js';

const START = new Chess().fen();
const TIMEOUT = 120_000;

function fenAfter(pgn: string): string {
  const chess = new Chess();
  chess.loadPgn(pgn);
  return chess.fen();
}

describeEngine('Stockfish', () => {
  let analyzer: EngineAnalyzer;
  let close: () => void;

  beforeAll(async () => {
    // One database for the whole file, so it outlives the per-test cleanup of the helpers.
    const dir = mkdtempSync(join(tmpdir(), 'o2a-stockfish-'));
    const { db } = initDatabase(join(dir, 'stockfish.db'));
    close = () => {
      db.$client.close();
      rmSync(dir, { recursive: true, force: true });
    };
    analyzer = stockfishAnalyzer(db);
    await analyzer.start();
  }, TIMEOUT);

  afterAll(async () => {
    await analyzer?.stop();
    close?.();
  });

  it('starts and stops twice without leaking processes', async () => {
    const other = stockfishAnalyzer(track(initDatabase(join(tempDir(), 'lifecycle.db')).db));
    for (let round = 0; round < 2; round++) {
      await other.start();
      const pid = other.pid as number;
      expect(isAlive(pid)).toBe(true);
      await other.stop();
      expect(isAlive(pid)).toBe(false);
    }
  });

  it(
    'evaluates the start position close to 0 with a legal best move',
    async () => {
      const result = await analyzer.analyse(START, 18);
      expect(result.scoreCp).toBeGreaterThanOrEqual(-60);
      expect(result.scoreCp).toBeLessThanOrEqual(60);
      expect(result.isMate).toBe(false);
      expect(new Chess().moves({ verbose: true }).map((m) => m.lan)).toContain(result.bestMove);
    },
    TIMEOUT,
  );

  it(
    'scores from the side to move: a queen up is strongly positive for both colours',
    async () => {
      // White without its queen, Black to move; Black without its queen, White to move.
      const black = await analyzer.analyse(
        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR b KQkq - 0 1',
        18,
      );
      const white = await analyzer.analyse(
        'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        18,
      );
      expect(black.scoreCp).toBeGreaterThan(500);
      expect(white.scoreCp).toBeGreaterThan(500);
    },
    TIMEOUT,
  );

  it(
    'converts a mate in one to +10000 with the mate flag',
    async () => {
      const result = await analyzer.analyse('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 18);
      expect(result).toMatchObject({ scoreCp: MATE_SCORE_CP, isMate: true, bestMove: 'a1a8' });
    },
    TIMEOUT,
  );

  it(
    'returns the top three moves of the start position, distinct and ordered',
    async () => {
      const top = await analyzer.topMoves(START, 18, 3);
      expect(top).toHaveLength(3);
      expect(new Set(top.map((line) => line.uci)).size).toBe(3);
      const scores = top.map((line) => line.scoreCp);
      expect(scores).toEqual([...scores].sort((a, b) => b - a));
    },
    TIMEOUT,
  );

  it(
    'ranks e4 above a3',
    async () => {
      const ranked = await analyzer.rankMoves(START, 18, ['a3', 'e4']);
      expect(ranked.map((line) => line.san)).toEqual(['e4', 'a3']);
    },
    TIMEOUT,
  );

  it(
    'gives no loss for the reference move itself and >= 200 for hanging a knight',
    async () => {
      // 1. e4 e5 2. Nf3 Nc6: 3. Nh4?? hangs the knight to Qxh4.
      const fen = fenAfter('1. e4 e5 2. Nf3 Nc6');
      await analyzer.newGame('hanging-knight');
      const same = await analyzer.evaluateWithPlayed(fen, 18, ['Bb5'], 'Bb5');
      expect(centipawnLoss(same.lines[0]?.scoreCp ?? 0, same.played.scoreCp)).toBe(0);
      const hang = await analyzer.evaluateWithPlayed(fen, 18, ['Bb5'], 'Nh4');
      const reference = hang.lines.find((line) => line.san === 'Bb5');
      expect(centipawnLoss(reference?.scoreCp ?? 0, hang.played.scoreCp)).toBeGreaterThanOrEqual(
        200,
      );
    },
    TIMEOUT,
  );

  it(
    'scores a played move outside the top five in the same search',
    async () => {
      const result = await analyzer.evaluateWithPlayed(START, 14, undefined, 'g4');
      expect(result.lines).toHaveLength(6);
      expect(result.played.san).toBe('g4');
    },
    TIMEOUT,
  );

  it(
    'recovers when the engine is killed mid-search',
    async () => {
      const search = analyzer.analyse(
        'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
        20,
      );
      const pid = analyzer.pid as number;
      setTimeout(() => process.kill(pid), 50);
      const result = await search;
      expect(result.isMate).toBe(false);
      expect(analyzer.pid).not.toBe(pid);
    },
    TIMEOUT,
  );
});
