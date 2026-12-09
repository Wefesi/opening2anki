import { readFileSync } from 'node:fs';
import { Chess, type Move } from 'chess.js';

/** One game of a PGN text whose main line chess.js could replay. */
export interface ParsedGame {
  /** Position of the game in the input, starting at 0. */
  index: number;
  /** Original text of the game, as stored in `games.pgn`. */
  pgn: string;
  /** Tag pairs exactly as written in the PGN (no defaults filled in). */
  headers: Record<string, string>;
  /** Main-line moves; variations, NAGs and comments are dropped by chess.js. */
  moves: Move[];
}

/** A game that could not be replayed; its headers are kept for header-only checks. */
export interface UnparsableGame {
  index: number;
  pgn: string;
  headers: Record<string, string>;
  error: string;
}

export type ParseResult = { ok: true; game: ParsedGame } | { ok: false; game: UnparsableGame };

const TAG_PAIR = /^\s*\[([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"\s*\]\s*$/;

function isTagLine(line: string): boolean {
  return line.trimStart().startsWith('[');
}

/**
 * Splits a multi-game PGN text into the text of each game. A new game starts at a tag line
 * that follows movetext; `%` escape lines are dropped.
 */
export function splitPgnGames(text: string): string[] {
  const games: string[] = [];
  let current: string[] = [];
  let seenMovetext = false;
  const flush = () => {
    const game = current.join('\n').trim();
    if (game !== '') games.push(game);
    current = [];
    seenMovetext = false;
  };
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (line.startsWith('%')) continue;
    if (isTagLine(line)) {
      if (seenMovetext) flush();
    } else if (line.trim() !== '') {
      seenMovetext = true;
    }
    current.push(line);
  }
  flush();
  return games;
}

/** Reads the tag pairs of one game as written; escaped quotes and backslashes are unescaped. */
export function parseHeaders(gameText: string): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const line of gameText.split('\n')) {
    if (!isTagLine(line)) continue;
    const match = TAG_PAIR.exec(line);
    if (match?.[1] !== undefined && match[2] !== undefined) {
      headers[match[1]] = match[2].replace(/\\(["\\])/g, '$1');
    }
  }
  return headers;
}

function parseGame(index: number, pgn: string): ParseResult {
  const headers = parseHeaders(pgn);
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
  } catch (error) {
    return {
      ok: false,
      game: { index, pgn, headers, error: error instanceof Error ? error.message : String(error) },
    };
  }
  return { ok: true, game: { index, pgn, headers, moves: chess.history({ verbose: true }) } };
}

/** Parses every game of a PGN text; a game that cannot be parsed does not affect the others. */
export function parsePgnString(text: string): ParseResult[] {
  return splitPgnGames(text).map((pgn, index) => parseGame(index, pgn));
}

/** Decodes PGN file bytes as UTF-8, falling back to Windows-1252 for invalid UTF-8. */
export function decodePgnBytes(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** Reads and parses a PGN file (UTF-8 with Windows-1252 fallback). */
export function parsePgnFile(path: string): ParseResult[] {
  return parsePgnString(decodePgnBytes(readFileSync(path)));
}
