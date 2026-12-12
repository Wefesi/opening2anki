import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createEngineAnalyzer,
  EngineAnalyzer,
  EngineFailure,
  toUci,
} from '../src/analysis/engine_analyzer.js';
import { EngineNotFound } from '../src/analysis/engine_discovery.js';
import type { Db } from '../src/db/client.js';
import { initDatabase } from '../src/db/migrate.js';
import { engineCache } from '../src/db/schema.js';
import { fakeEngine, isAlive } from './engine_helpers.js';
import { tempDir, track } from './helpers.js';

const START = new Chess().fen();
const START_KEY = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

let db: Db;
let dbPath: string;
const running: EngineAnalyzer[] = [];

beforeEach(() => {
  dbPath = join(tempDir(), 'engine.db');
  db = track(initDatabase(dbPath).db);
});

afterEach(async () => {
  await Promise.all(running.splice(0).map((analyzer) => analyzer.stop()));
});

async function started(analyzer: EngineAnalyzer): Promise<EngineAnalyzer> {
  running.push(analyzer);
  await analyzer.start();
  return analyzer;
}

const goCount = (commands: string[]) => commands.filter((c) => c.startsWith('go ')).length;

async function waitFor(condition: () => boolean): Promise<void> {
  for (let i = 0; i < 200 && !condition(); i++) await new Promise((r) => setTimeout(r, 25));
  expect(condition()).toBe(true);
}

describe('EngineAnalyzer lifecycle', () => {
  it('starts with the UCI handshake and Threads/Hash, and stops without leaking processes', async () => {
    const fake = fakeEngine(db);
    const analyzer = new EngineAnalyzer(fake.options({ threads: 2, hashMb: 64 }));
    for (let round = 0; round < 2; round++) {
      await analyzer.start();
      await analyzer.start();
      const pid = analyzer.pid as number;
      expect(isAlive(pid)).toBe(true);
      await analyzer.stop();
      expect(analyzer.pid).toBeUndefined();
      expect(isAlive(pid)).toBe(false);
    }
    await analyzer.stop();
    expect(fake.commands().slice(0, 4)).toEqual([
      'uci',
      'setoption name Threads value 2',
      'setoption name Hash value 64',
      'isready',
    ]);
    expect(fake.commands().filter((c) => c === 'quit')).toHaveLength(2);
  });

  it('kills an engine that ignores quit after the grace period', async () => {
    const fake = fakeEngine(db, ['--hang-first', '1', '--ignore-quit']);
    const analyzer = await started(new EngineAnalyzer(fake.options({ stopGraceMs: 50 })));
    const pid = analyzer.pid as number;
    const search = analyzer.analyse(START, 10);
    await waitFor(() => existsSync(fake.statePath));
    const rejected = expect(search).rejects.toThrow(/not running/);
    await analyzer.stop();
    await rejected;
    expect(isAlive(pid)).toBe(false);
  });

  it('does not cache the early result Stockfish prints when stopped mid-search', async () => {
    const fake = fakeEngine(db, ['--hang-first', '1']);
    const analyzer = await started(new EngineAnalyzer(fake.options()));
    const search = analyzer.analyse(START, 10);
    await waitFor(() => existsSync(fake.statePath));
    const rejected = expect(search).rejects.toThrow(/stopped during the search/);
    await analyzer.stop();
    await rejected;
    expect(db.select().from(engineCache).all()).toEqual([]);
  });

  it('shares one engine process between concurrent start() calls', async () => {
    const fake = fakeEngine(db);
    const analyzer = new EngineAnalyzer(fake.options());
    running.push(analyzer);
    await Promise.all([analyzer.start(), analyzer.start()]);
    expect(fake.commands().filter((c) => c === 'uci')).toHaveLength(1);
  });

  it('rejects a line count below one', async () => {
    const analyzer = await started(new EngineAnalyzer(fakeEngine(db).options()));
    await expect(analyzer.topMoves(START, 10, 0)).rejects.toThrow(/positive integer/);
  });

  it('rejects searches before start()', async () => {
    const analyzer = new EngineAnalyzer(fakeEngine(db).options());
    await expect(analyzer.analyse(START, 10)).rejects.toThrow(EngineFailure);
  });

  it('fails start() with EngineFailure when the engine exits during the handshake', async () => {
    const analyzer = new EngineAnalyzer(fakeEngine(db, ['--exit-on-start']).options());
    await expect(analyzer.start()).rejects.toThrow(/could not be started/);
  });

  it('fails start() when the executable cannot run', async () => {
    const command = join(tempDir(), 'no-such-engine.exe');
    const analyzer = new EngineAnalyzer({ command, threads: 1, hashMb: 16, db });
    await expect(analyzer.start()).rejects.toThrow(EngineFailure);
  });

  it('createEngineAnalyzer reports a missing Stockfish as EngineNotFound', () => {
    const config = { stockfishPath: 'stockfish', engineThreads: 1, engineHashMb: 16 };
    expect(() => createEngineAnalyzer(config, db, { PATH: '' })).toThrow(EngineNotFound);
    const command = join(tempDir(), 'missing', 'stockfish');
    expect(() => createEngineAnalyzer({ ...config, stockfishPath: command }, db)).toThrow(
      /STOCKFISH_PATH/,
    );
  });
});

describe('EngineAnalyzer searches', () => {
  it('sends the position, MultiPV and depth and returns the deepest line', async () => {
    const fake = fakeEngine(db);
    const analyzer = await started(new EngineAnalyzer(fake.options()));
    const result = await analyzer.analyse(`${START_KEY} 3 9`, 12);
    expect(result).toEqual({
      scoreCp: 100,
      isMate: false,
      bestMove: 'e2e4',
      bestMoveSan: 'e4',
      pv: ['e2e4'],
    });
    expect(fake.commands()).toContain(`position fen ${START_KEY} 0 1`);
    expect(fake.commands()).toContain('setoption name MultiPV value 1');
    expect(fake.commands()).toContain('go depth 12');
  });

  it('topMoves returns n lines best first; rankMoves restricts the search to the candidates', async () => {
    const fake = fakeEngine(db);
    const analyzer = await started(new EngineAnalyzer(fake.options()));
    const top = await analyzer.topMoves(START, 10, 3);
    expect(top.map((line) => [line.san, line.scoreCp])).toEqual([
      ['e4', 100],
      ['d4', 90],
      ['Nf3', 80],
    ]);
    const ranked = await analyzer.rankMoves(START, 10, ['e4', 'a2a3', 'e2e4']);
    expect(fake.commands()).toContain('go depth 10 searchmoves a2a3 e2e4');
    expect(ranked.map((line) => line.uci)).toEqual(['a2a3', 'e2e4']);
    await expect(analyzer.rankMoves(START, 10, [])).rejects.toThrow(/at least one/);
    await expect(analyzer.rankMoves(START, 10, ['e5'])).rejects.toThrow(/Illegal move/);
  });

  it('clamps the number of lines to the legal moves and refuses positions without moves', async () => {
    const fake = fakeEngine(db, ['--moves', 'a1b2']);
    const analyzer = await started(new EngineAnalyzer(fake.options()));
    // The only legal move is Kxb2.
    const lines = await analyzer.topMoves('7k/8/8/8/8/8/1r6/K7 w - - 0 1', 8, 5);
    expect(lines).toHaveLength(1);
    expect(fake.commands()).toContain('setoption name MultiPV value 1');
    const mated = new Chess();
    mated.loadPgn('1. f3 e5 2. g4 Qh4#');
    await expect(analyzer.analyse(mated.fen(), 8)).rejects.toThrow(/no legal moves/);
  });

  it('runs concurrent requests one after another on the single engine', async () => {
    const fake = fakeEngine(db);
    const analyzer = await started(new EngineAnalyzer(fake.options()));
    const [a, b] = await Promise.all([analyzer.analyse(START, 10), analyzer.analyse(START, 11)]);
    expect([a.scoreCp, b.scoreCp]).toEqual([100, 200]);
  });

  it('rejects an engine move that is illegal in the position', async () => {
    const fake = fakeEngine(db, ['--moves', 'e2e5']);
    const analyzer = await started(new EngineAnalyzer(fake.options()));
    await expect(analyzer.analyse(START, 10)).rejects.toThrow(/illegal move: e2e5/);
  });
});

describe('evaluateWithPlayed', () => {
  it('takes all scores from one search when the played move is among the top five', async () => {
    const fake = fakeEngine(db);
    const analyzer = await started(new EngineAnalyzer(fake.options()));
    const result = await analyzer.evaluateWithPlayed(START, 10, undefined, 'c4');
    expect(goCount(fake.commands())).toBe(1);
    expect(result.lines).toHaveLength(5);
    expect(result.played).toMatchObject({ uci: 'c2c4', san: 'c4', scoreCp: 70 });
  });

  it('replaces the top five by one search over them plus a missing played move', async () => {
    const fake = fakeEngine(db);
    const analyzer = await started(new EngineAnalyzer(fake.options()));
    const result = await analyzer.evaluateWithPlayed(START, 10, undefined, 'Nc3');
    expect(goCount(fake.commands())).toBe(2);
    expect(fake.commands().at(-1)).toBe('go depth 10 searchmoves b1c3 c2c4 d2d4 e2e3 e2e4 g1f3');
    expect(result.lines).toHaveLength(6);
    // Every score comes from the second search (scores 150..200), none from the first.
    expect(result.lines.every((line) => line.scoreCp > 100)).toBe(true);
    expect(result.played.uci).toBe('b1c3');
  });

  it('searches candidates plus the played move in book mode', async () => {
    const fake = fakeEngine(db);
    const analyzer = await started(new EngineAnalyzer(fake.options()));
    const result = await analyzer.evaluateWithPlayed(START, 10, ['e2e4', 'd2d4'], 'a3');
    expect(goCount(fake.commands())).toBe(1);
    expect(fake.commands().at(-1)).toBe('go depth 10 searchmoves a2a3 d2d4 e2e4');
    expect(result.lines.map((line) => line.uci).sort()).toEqual(['a2a3', 'd2d4', 'e2e4']);
    expect(result.played.san).toBe('a3');
  });
});

describe('crash and timeout recovery', () => {
  it('restarts a crashed engine once and returns the result', async () => {
    const fake = fakeEngine(db, ['--crash-first', '1']);
    const analyzer = await started(new EngineAnalyzer(fake.options()));
    const firstPid = analyzer.pid;
    expect((await analyzer.analyse(START, 10)).bestMove).toBe('e2e4');
    expect(analyzer.pid).not.toBe(firstPid);
    expect(fake.commands().filter((c) => c === 'uci')).toHaveLength(2);
  });

  it('recovers when the engine process is killed mid-search', async () => {
    const fake = fakeEngine(db, ['--hang-first', '1']);
    const analyzer = await started(new EngineAnalyzer(fake.options()));
    const pid = analyzer.pid as number;
    const search = analyzer.analyse(START, 10);
    await waitFor(() => existsSync(fake.statePath));
    process.kill(pid);
    expect((await search).bestMove).toBe('e2e4');
    expect(isAlive(pid)).toBe(false);
  });

  it('restarts an engine that does not answer in time', async () => {
    const fake = fakeEngine(db, ['--hang-first', '1']);
    const analyzer = await started(
      new EngineAnalyzer(fake.options({ searchTimeoutMs: () => 300 })),
    );
    expect((await analyzer.analyse(START, 10)).scoreCp).toBe(100);
  });

  it('fails only the current analysis after a second failure', async () => {
    const fake = fakeEngine(db, ['--crash-first', '2']);
    const analyzer = await started(new EngineAnalyzer(fake.options()));
    await expect(analyzer.analyse(START, 10)).rejects.toThrow(/failed after a restart/);
    expect(analyzer.pid).toBeUndefined();
    expect((await analyzer.analyse(START, 11)).bestMove).toBe('e2e4');
    expect(JSON.parse(readFileSync(fake.statePath, 'utf8'))).toEqual({ crash: 3 });
  });
});

describe('engine cache', () => {
  it('answers an identical search from the database, also with a new analyzer or after a restart', async () => {
    const fake = fakeEngine(db);
    const first = await started(new EngineAnalyzer(fake.options()));
    const result = await first.topMoves(START, 10, 2);
    expect(await first.topMoves(`${START_KEY} 5 20`, 10, 2)).toEqual(result);
    expect(goCount(fake.commands())).toBe(1);

    const second = await started(new EngineAnalyzer(fake.options()));
    expect(await second.topMoves(START, 10, 2)).toEqual(result);
    db.$client.close();
    const reopened = track(initDatabase(dbPath).db);
    const third = await started(new EngineAnalyzer(fake.options({ db: reopened })));
    expect(await third.topMoves(START, 10, 2)).toEqual(result);
    expect(goCount(fake.commands())).toBe(1);
  });

  it('searches again for another depth, line count or candidate set', async () => {
    const fake = fakeEngine(db);
    const analyzer = await started(
      new EngineAnalyzer(fake.options({ now: () => new Date('2026-12-12T09:00:00.000Z') })),
    );
    await analyzer.analyse(START, 10);
    await analyzer.analyse(START, 12);
    await analyzer.topMoves(START, 10, 3);
    await analyzer.rankMoves(START, 10, ['e4', 'd4']);
    await analyzer.rankMoves(START, 10, ['d4', 'e4']);
    await analyzer.rankMoves(START, 10, ['e4', 'c4']);
    expect(goCount(fake.commands())).toBe(5);
    const rows = db.select().from(engineCache).all();
    expect(rows.map((row) => [row.depth, row.movesKey])).toEqual([
      [10, '*1'],
      [12, '*1'],
      [10, '*3'],
      [10, 'd2d4 e2e4'],
      [10, 'c2c4 e2e4'],
    ]);
    expect(rows[0]).toMatchObject({ fen: START_KEY, createdAt: '2026-12-12T09:00:00.000Z' });
    expect(JSON.parse(rows[0]?.resultJson ?? '')).toEqual([
      { uci: 'e2e4', scoreCp: 100, isMate: false, pv: ['e2e4'], san: 'e4' },
    ]);
  });

  it('rejects a duplicate cache key', () => {
    const row = { fen: START_KEY, depth: 18, movesKey: '*1', resultJson: '[]', createdAt: 'x' };
    db.insert(engineCache).values(row).run();
    db.insert(engineCache)
      .values({ ...row, depth: 10 })
      .run();
    expect(() => db.insert(engineCache).values(row).run()).toThrow(/UNIQUE constraint/);
  });
});

describe('hash reuse', () => {
  it('sends ucinewgame once per game', async () => {
    const fake = fakeEngine(db);
    const analyzer = await started(new EngineAnalyzer(fake.options()));
    await analyzer.newGame('game-1');
    await analyzer.analyse(START, 10);
    await analyzer.newGame('game-1');
    await analyzer.analyse(START, 11);
    await analyzer.newGame('game-2');
    await analyzer.analyse(START, 12);
    await analyzer.newGame('game-2');
    const commands = fake.commands();
    expect(commands.filter((c) => c === 'ucinewgame')).toHaveLength(2);
    expect(commands.indexOf('ucinewgame')).toBeLessThan(commands.indexOf('go depth 10'));
    expect(commands.lastIndexOf('ucinewgame')).toBeGreaterThan(commands.indexOf('go depth 11'));
  });
});

describe('toUci', () => {
  it('converts SAN and UCI, including castling and promotion', () => {
    expect(toUci(START, 'Nf3')).toBe('g1f3');
    expect(toUci(START_KEY, 'e2e4')).toBe('e2e4');
    expect(toUci('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'O-O-O')).toBe('e1c1');
    expect(toUci('8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a8=N')).toBe('a7a8n');
    expect(toUci('8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a7a8q')).toBe('a7a8q');
    expect(() => toUci(START, 'e5')).toThrow(/Illegal move "e5"/);
  });
});
