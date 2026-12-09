import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { normalise, toFullFen } from '../src/positions.js';

describe('normalise', () => {
  it('maps FENs that differ only in the move counters to the same key', () => {
    const a = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3';
    const b = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 14 9';
    expect(normalise(a)).toBe(normalise(b));
    expect(normalise(a)).toBe('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -');
  });

  it('maps a transposition reached at a different move number to the same key', () => {
    const viaE4 = new Chess();
    for (const san of ['e4', 'e5', 'Nf3', 'Nc6']) viaE4.move(san);
    const viaNf3 = new Chess();
    for (const san of ['Nf3', 'Nc6', 'e4', 'e5']) viaNf3.move(san);
    expect(normalise(viaE4.fen())).toBe(normalise(viaNf3.fen()));
  });

  it('drops an en-passant square no pawn can capture on', () => {
    expect(normalise('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1')).toBe(
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq -',
    );
  });

  it('keeps an en-passant square that allows a capture', () => {
    const fen = 'rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3';
    expect(normalise(fen)).toBe('rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6');
  });

  it('rejects an invalid FEN', () => {
    expect(() => normalise('not a fen')).toThrow();
  });

  it('turns a key back into a six-field FEN', () => {
    const key = normalise(new Chess().fen());
    expect(toFullFen(key)).toBe(new Chess().fen());
  });
});
