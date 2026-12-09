import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

/** Folder of the bundled Lichess `chess-openings` TSV files (CC0, see its README). */
export const DEFAULT_OPENINGS_DIR = fileURLToPath(new URL('../data/openings/', import.meta.url));

export const UNKNOWN_OPENING = 'Unknown opening';

export interface OpeningName {
  eco: string | null;
  name: string;
}

/**
 * Position key of the catalogue: piece placement, side to move, castling rights and en-passant
 * square of a FEN, without the move counters. chess.js only writes an en-passant square when a
 * capture is possible, so transpositions map to the same key.
 */
export function positionKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

/** Opening names by position, built from the Lichess catalogue. */
export class OpeningCatalogue {
  constructor(private readonly byPosition: ReadonlyMap<string, OpeningName>) {}

  get size(): number {
    return this.byPosition.size;
  }

  /**
   * Name and ECO code of the deepest catalogued position among the given positions (FENs after
   * each ply, in game order) within the first `maxPly` plies. Matching by position recognises
   * transpositions; no match gives "Unknown opening".
   */
  classify(fensAfterEachPly: readonly string[], maxPly: number): OpeningName {
    for (let ply = Math.min(maxPly, fensAfterEachPly.length); ply >= 1; ply--) {
      const fen = fensAfterEachPly[ply - 1];
      const entry = fen === undefined ? undefined : this.byPosition.get(positionKey(fen));
      if (entry !== undefined) return entry;
    }
    return { eco: null, name: UNKNOWN_OPENING };
  }
}

/**
 * Builds the catalogue from TSV text (`eco`, `name`, `pgn` columns with a header row) by replaying
 * every line. When several lines reach the same position, the first one wins.
 */
export function buildOpeningCatalogue(tsvFiles: readonly string[]): OpeningCatalogue {
  const byPosition = new Map<string, OpeningName>();
  for (const tsv of tsvFiles) {
    for (const line of tsv.split(/\r?\n/).slice(1)) {
      const [eco, name, pgn] = line.split('\t');
      if (eco === undefined || name === undefined || pgn === undefined) continue;
      const chess = new Chess();
      chess.loadPgn(pgn);
      const key = positionKey(chess.fen());
      if (!byPosition.has(key)) byPosition.set(key, { eco, name });
    }
  }
  return new OpeningCatalogue(byPosition);
}

/** Loads all `*.tsv` files of the catalogue folder; done once at start, then passed around. */
export function loadOpeningCatalogue(dir: string = DEFAULT_OPENINGS_DIR): OpeningCatalogue {
  const files = readdirSync(dir)
    .filter((file) => file.endsWith('.tsv'))
    .sort();
  return buildOpeningCatalogue(files.map((file) => readFileSync(join(dir, file), 'utf8')));
}
