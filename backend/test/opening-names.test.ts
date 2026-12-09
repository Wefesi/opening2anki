import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import {
  buildOpeningCatalogue,
  loadOpeningCatalogue,
  positionKey,
  UNKNOWN_OPENING,
} from '../src/importer/opening_names.js';
import { parsePgnFile } from '../src/importer/pgn_parser.js';
import { fixture } from './helpers.js';

const catalogue = loadOpeningCatalogue();

function fensOf(sans: string[]): string[] {
  const chess = new Chess();
  return sans.map((san) => {
    chess.move(san);
    return chess.fen();
  });
}

function fensOfFixture(name: string): string[] {
  const [result] = parsePgnFile(fixture(name));
  if (result?.ok !== true) throw new Error(`fixture ${name} does not parse`);
  return result.game.moves.map((move) => move.after);
}

describe('opening catalogue', () => {
  it('loads every line of the bundled Lichess catalogue', () => {
    expect(catalogue.size).toBeGreaterThan(3000);
  });

  it('gives the same name and ECO for the same moves from Lichess and Chess.com', () => {
    const lichess = catalogue.classify(fensOfFixture('lichess_headers.pgn'), 30);
    const chesscom = catalogue.classify(fensOfFixture('chesscom_headers.pgn'), 30);
    expect(lichess).toEqual({
      eco: 'C54',
      name: 'Italian Game: Classical Variation, Giuoco Pianissimo',
    });
    expect(chesscom).toEqual(lichess);
  });

  it('recognises a transposition into a catalogued position', () => {
    const transposed = catalogue.classify(fensOf(['Nf3', 'Nc6', 'e4', 'e5', 'Bc4', 'Bc5']), 30);
    expect(transposed).toEqual({ eco: 'C50', name: 'Italian Game: Giuoco Piano' });
  });

  it('only looks at positions within the opening window', () => {
    const fens = fensOf(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5']);
    expect(catalogue.classify(fens, 2)).toEqual({ eco: 'C20', name: "King's Pawn Game" });
  });

  it('names a game without catalogued positions "Unknown opening"', () => {
    expect(catalogue.classify([], 30)).toEqual({ eco: null, name: UNKNOWN_OPENING });
    const small = buildOpeningCatalogue(['eco\tname\tpgn\nA00\tTest Opening\t1. a3\n']);
    expect(small.classify(fensOf(['e4', 'e5']), 30)).toEqual({ eco: null, name: UNKNOWN_OPENING });
  });

  it('keeps the first line when two lines reach the same position and skips bad rows', () => {
    const small = buildOpeningCatalogue([
      'eco\tname\tpgn\nB00\tFirst\t1. e4 e5 2. Nf3\nX\n',
      'eco\tname\tpgn\nC00\tSecond\t1. Nf3 e5 2. e4\n',
    ]);
    expect(small.size).toBe(1);
    expect(small.classify(fensOf(['Nf3', 'e5', 'e4']), 30).name).toBe('First');
  });

  it('ignores move counters in the position key', () => {
    expect(positionKey('8/8/8/8/8/8/8/K6k w - - 12 40')).toBe('8/8/8/8/8/8/8/K6k w - -');
  });
});
