import { describe, expect, it } from 'vitest';
import {
  centipawnLoss,
  collectLines,
  type InfoLine,
  MATE_SCORE_CP,
  parseInfoLine,
  scoreToCp,
} from '../src/analysis/uci.js';

describe('parseInfoLine', () => {
  it('reads depth, multipv, a centipawn score and the PV of a Stockfish line', () => {
    const line =
      'info depth 18 seldepth 24 multipv 2 score cp -35 wdl 30 900 70 nodes 123456 nps 900000 hashfull 50 tbhits 0 time 140 pv e7e5 g1f3 b8c6';
    expect(parseInfoLine(line)).toEqual({
      depth: 18,
      multipv: 2,
      score: { kind: 'cp', value: -35 },
      pv: ['e7e5', 'g1f3', 'b8c6'],
    });
  });

  it('defaults multipv to 1 and reads mate scores and bounds', () => {
    expect(parseInfoLine('info depth 5 score mate -3 lowerbound pv h7h8')).toEqual({
      depth: 5,
      multipv: 1,
      score: { kind: 'mate', value: -3 },
      bound: 'lower',
      pv: ['h7h8'],
    });
    expect(parseInfoLine('info depth 5 score cp 10 upperbound pv a2a3')?.bound).toBe('upper');
  });

  it('ignores lines without a score, a PV or a depth, strings and other output', () => {
    expect(parseInfoLine('info depth 10 currmove e2e4 currmovenumber 1')).toBeUndefined();
    expect(parseInfoLine('info depth 0 score mate 0')).toBeUndefined();
    expect(parseInfoLine('info score cp 5 pv e2e4')).toBeUndefined();
    expect(parseInfoLine('info depth 3 score wdl 1 pv e2e4')).toBeUndefined();
    expect(parseInfoLine('info string NNUE evaluation using nn.nnue pv e2e4')).toBeUndefined();
    expect(parseInfoLine('bestmove e2e4 ponder e7e5')).toBeUndefined();
  });
});

describe('scoreToCp', () => {
  it('keeps centipawn scores', () => {
    expect(scoreToCp({ kind: 'cp', value: -120 })).toEqual({ scoreCp: -120, isMate: false });
  });

  it('maps a mate for the side to move to +10000 and getting mated to -10000', () => {
    expect(scoreToCp({ kind: 'mate', value: 1 })).toEqual({ scoreCp: MATE_SCORE_CP, isMate: true });
    expect(parseInfoLine('info depth 20 score mate 4 pv d1h5')?.score).toEqual({
      kind: 'mate',
      value: 4,
    });
    expect(scoreToCp({ kind: 'mate', value: -2 })).toEqual({ scoreCp: -10000, isMate: true });
    expect(scoreToCp({ kind: 'mate', value: 0 })).toEqual({ scoreCp: -10000, isMate: true });
  });
});

describe('collectLines', () => {
  const info = (depth: number, multipv: number, cp: number, move: string): InfoLine => ({
    depth,
    multipv,
    score: { kind: 'cp', value: cp },
    pv: [move, 'x'],
  });

  it('keeps the deepest exact line per multipv, ordered best first', () => {
    const lines = collectLines([
      info(17, 1, 40, 'e2e4'),
      info(17, 2, 30, 'd2d4'),
      info(18, 1, 25, 'd2d4'),
      info(18, 2, 35, 'e2e4'),
      { ...info(18, 2, 99, 'c2c4'), bound: 'lower' },
    ]);
    expect(lines).toEqual([
      { uci: 'e2e4', scoreCp: 35, isMate: false, pv: ['e2e4', 'x'] },
      { uci: 'd2d4', scoreCp: 25, isMate: false, pv: ['d2d4', 'x'] },
    ]);
  });

  it('lets a later line win at equal depth and keeps multipv order on equal scores', () => {
    const lines = collectLines([info(10, 2, 0, 'a2a3'), info(10, 1, 0, 'h2h3')]);
    expect(lines.map((line) => line.uci)).toEqual(['h2h3', 'a2a3']);
    expect(collectLines([info(10, 1, 5, 'a2a3'), info(10, 1, 7, 'b2b3')])[0]?.uci).toBe('b2b3');
    expect(collectLines([])).toEqual([]);
  });
});

describe('centipawnLoss', () => {
  it('is 0 when the played move is the reference or better', () => {
    expect(centipawnLoss(30, 30)).toBe(0);
    expect(centipawnLoss(30, 45)).toBe(0);
  });

  it('is the difference otherwise, also exactly at the mistake threshold', () => {
    expect(centipawnLoss(20, -30)).toBe(50);
    expect(centipawnLoss(20, -29)).toBe(49);
    expect(centipawnLoss(MATE_SCORE_CP, 0)).toBe(10000);
  });
});
