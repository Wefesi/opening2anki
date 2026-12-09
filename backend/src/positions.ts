import { Chess } from 'chess.js';

/**
 * Normalised position key: piece placement, side to move, castling rights and en-passant square,
 * without the half-move clock and the full-move number. The FEN is read through chess.js, which
 * keeps an en-passant square only when an en-passant capture is possible, so transpositions and
 * the same position at different move numbers map to the same key. Used as the key of the
 * opening and engine caches and for card identity. Throws on an invalid FEN.
 */
export function normalise(fen: string): string {
  return new Chess(fen.trim()).fen().split(' ').slice(0, 4).join(' ');
}

/** A full FEN for a normalised key, with move counters `0 1` (for services that need six fields). */
export function toFullFen(key: string): string {
  return `${key} 0 1`;
}
