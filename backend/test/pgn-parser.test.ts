import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  decodePgnBytes,
  parseHeaders,
  parsePgnFile,
  parsePgnString,
  splitPgnGames,
} from '../src/importer/pgn_parser.js';
import { fixture } from './helpers.js';

describe('splitPgnGames', () => {
  it('splits at each header block that follows movetext', () => {
    const games = splitPgnGames(readFileSync(fixture('multi_game.pgn'), 'utf8'));
    expect(games).toHaveLength(3);
    expect(games[1]).toMatch(/^\[Event "Casual game"\]/);
    expect(games[1]).toContain('5. Ke3');
  });

  it('handles CRLF line endings, a BOM, escape lines and blank input', () => {
    const text = '﻿% exported\r\n[Event "A"]\r\n\r\n1. e4 *\r\n\r\n[Event "B"]\r\n\r\n1. d4 *\r\n';
    expect(splitPgnGames(text)).toEqual(['[Event "A"]\n\n1. e4 *', '[Event "B"]\n\n1. d4 *']);
    expect(splitPgnGames('  \n\n')).toEqual([]);
  });

  it('accepts a game without headers', () => {
    expect(splitPgnGames('1. e4 e5 *')).toEqual(['1. e4 e5 *']);
  });
});

describe('parseHeaders', () => {
  it('reads tag pairs as written, with escapes resolved', () => {
    const headers = parseHeaders('[White "O\\"Brien"]\n[Black "A\\\\B"]\n[Bad tag]\n\n1. e4 *');
    expect(headers).toEqual({ White: 'O"Brien', Black: 'A\\B' });
  });
});

describe('parsePgnString', () => {
  it('parses valid games and reports a malformed one without affecting the others', () => {
    const results = parsePgnString(readFileSync(fixture('multi_game.pgn'), 'utf8'));
    expect(results.map((result) => result.ok)).toEqual([true, false, true]);
    const failed = results[1];
    if (failed?.ok !== false) throw new Error('expected a parse failure');
    expect(failed.game.index).toBe(1);
    expect(failed.game.error).toMatch(/Ke3/);
    expect(failed.game.headers.White).toBe('Bob');
    const last = results[2];
    if (last?.ok !== true) throw new Error('expected a parsed game');
    expect(last.game.index).toBe(2);
    expect(last.game.moves).toHaveLength(12);
  });

  it('keeps only the main line of a game with variations, NAGs and comments', () => {
    const [result] = parsePgnFile(fixture('variations_comments.pgn'));
    if (result?.ok !== true) throw new Error('expected a parsed game');
    expect(result.game.moves.map((move) => move.san).join(' ')).toBe(
      'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O',
    );
    expect(result.game.pgn).toContain('(1... c5');
  });

  it('keeps clock comments of Chess.com games out of the moves', () => {
    const [result] = parsePgnFile(fixture('chesscom_headers.pgn'));
    if (result?.ok !== true) throw new Error('expected a parsed game');
    expect(result.game.moves).toHaveLength(16);
  });

  it('does not fill in missing headers', () => {
    const [result] = parsePgnString('[White "A"]\n\n1. e4 *');
    if (result?.ok !== true) throw new Error('expected a parsed game');
    expect(result.game.headers).toEqual({ White: 'A' });
  });

  it('reports an illegal move as a parse failure', () => {
    const results = parsePgnString('[White "A"]\n\n1. e4 e5 2. Qxf7 *');
    expect(results[0]?.ok).toBe(false);
  });
});

describe('PGN file encoding', () => {
  it('reads UTF-8 files', () => {
    const bytes = new TextEncoder().encode('[White "Jürgen"]\n\n1. e4 *');
    expect(decodePgnBytes(bytes)).toContain('Jürgen');
  });

  it('falls back to Windows-1252 for files that are not valid UTF-8', () => {
    const [result] = parsePgnFile(fixture('cp1252.pgn'));
    if (result?.ok !== true) throw new Error('expected a parsed game');
    expect(result.game.headers.White).toBe('Jürgen Müller');
  });
});
