import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Db } from '../src/db/client.js';
import { initDatabase } from '../src/db/migrate.js';
import { games } from '../src/db/schema.js';
import { loadOpeningCatalogue } from '../src/importer/opening_names.js';
import {
  type ImportOptions,
  importPgnFile,
  importPgnString,
  importPlatformGames,
  manualGameFingerprint,
  type PlatformGame,
} from '../src/importer/pgn_importer.js';
import { parsePgnString } from '../src/importer/pgn_parser.js';
import { defaultSettings } from '../src/settings/schema.js';
import { fixture, tempDir, track } from './helpers.js';

const catalogue = loadOpeningCatalogue();
const SAMPLE_GAMES = join(import.meta.dirname, '..', '..', 'examples', 'sample_games.pgn');
const NOW = new Date('2026-12-08T12:00:00.000Z');

let db: Db;

beforeEach(() => {
  db = track(initDatabase(join(tempDir(), 'import.db')).db);
});

function options(patch: Partial<ImportOptions['settings']> = {}, color?: 'white' | 'black') {
  return {
    settings: { ...defaultSettings(), lichess_username: 'Alice', ...patch },
    catalogue,
    now: NOW,
    ...(color === undefined ? {} : { color }),
  } satisfies ImportOptions;
}

function storedGames() {
  return db.select().from(games).all();
}

/** The `n`-th game of a fixture file, as text. */
function gameText(path: string, n: number): string {
  const text = readFileSync(path, 'utf8')
    .split(/\n(?=\[Event )/)
    .at(n);
  if (text === undefined) throw new Error(`no game ${n} in ${path}`);
  return text;
}

describe('manual PGN import', () => {
  it('stores the valid games of a file and reports the malformed one', () => {
    const summary = importPgnFile(db, fixture('multi_game.pgn'), options());
    expect(summary).toMatchObject({
      found: 3,
      stored: 2,
      duplicates: 0,
      skipped: { parse_error: 1 },
    });
    expect(summary.skippedGames).toEqual([
      { index: 1, reason: 'parse_error', detail: expect.stringMatching(/Ke3/) },
    ]);
    expect(storedGames()).toHaveLength(2);
  });

  it('stores a Windows-1252 file with the player name intact', () => {
    expect(importPgnFile(db, fixture('cp1252.pgn'), options()).stored).toBe(1);
    expect(storedGames()[0]?.opponent).toBe('Jürgen Müller');
  });

  it('stores the metadata of a Lichess game', () => {
    importPgnFile(db, fixture('lichess_headers.pgn'), options());
    const [game] = storedGames();
    expect(game).toMatchObject({
      source: 'manual',
      myColor: 'white',
      opponent: 'giuoco_fan',
      result: '1-0',
      playedAt: '2026-11-12T20:05:31.000Z',
      timeControl: 'rapid',
      siteUrl: 'https://lichess.org/Gp4nT0oA',
      eco: 'C54',
      openingName: 'Italian Game: Classical Variation, Giuoco Pianissimo',
      importedAt: NOW.toISOString(),
      processed: false,
    });
    expect(game?.pgn).toBe(readFileSync(fixture('lichess_headers.pgn'), 'utf8').trim());
    expect(game?.externalId).toMatch(/^[0-9a-f]{64}$/);
  });

  it('gives the same opening to the same moves from Lichess and Chess.com', () => {
    importPgnFile(db, fixture('lichess_headers.pgn'), options());
    importPgnFile(db, fixture('chesscom_headers.pgn'), options());
    const [lichess, chesscom] = storedGames();
    expect(chesscom?.myColor).toBe('black');
    expect(chesscom?.timeControl).toBe('rapid');
    expect([chesscom?.eco, chesscom?.openingName]).toEqual([lichess?.eco, lichess?.openingName]);
  });

  it('skips a Chess960 game with reason variant even though its moves do not parse', () => {
    const summary = importPgnFile(db, fixture('chess960.pgn'), options());
    expect(summary.skipped).toEqual({ variant: 1 });
    expect(storedGames()).toHaveLength(0);
  });

  it('skips a game from a set-up position', () => {
    expect(importPgnFile(db, fixture('setup_fen.pgn'), options()).skipped).toEqual({
      custom_start: 1,
    });
  });

  it('skips a game in which the user made only 3 moves', () => {
    expect(importPgnFile(db, fixture('three_moves.pgn'), options()).skipped).toEqual({
      too_short: 1,
    });
  });

  it('skips a correspondence game', () => {
    const pgn = gameText(fixture('lichess_headers.pgn'), 0).replace('600+5', '-');
    expect(importPgnString(db, pgn, options()).skipped).toEqual({ correspondence: 1 });
  });

  it('stores a manual game without TimeControl header and with 20 user moves', () => {
    const summary = importPgnFile(db, SAMPLE_GAMES, options({ lichess_username: 'SampleUser' }));
    expect(summary.stored).toBe(5);
    const otb = storedGames().find((game) => game.opponent === 'Berger, Anna');
    expect(otb?.timeControl).toBe('classical');
    const pgn = '[White "Alice"]\n[Black "Bob"]\n\n'.concat(
      '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O ',
      '9. h3 Nb8 10. d4 Nbd7 11. Nbd2 Bb7 12. Bc2 Re8 13. Nf1 Bf8 14. Ng3 g6 15. a4 c5 ',
      '16. d5 c4 17. Bg5 h6 18. Be3 Nc5 19. Qd2 h5 20. Bg5 Be7 *',
    );
    const manual = importPgnString(db, pgn, options());
    expect(manual.stored).toBe(1);
    expect(storedGames().at(-1)).toMatchObject({ timeControl: null, playedAt: null, result: '*' });
  });

  it('skips games without a matching username unless a colour is given', () => {
    const noMatch = options({ lichess_username: 'nobody', chesscom_username: '' });
    expect(importPgnFile(db, fixture('lichess_headers.pgn'), noMatch).skipped).toEqual({
      unknown_color: 1,
    });
    const explicit = { ...noMatch, color: 'black' as const };
    expect(importPgnFile(db, fixture('lichess_headers.pgn'), explicit).stored).toBe(1);
    expect(storedGames()[0]).toMatchObject({ myColor: 'black', opponent: 'Alice' });
  });

  it('matches the Chess.com username too', () => {
    const settings = { lichess_username: '', chesscom_username: 'ALICE' };
    expect(importPgnFile(db, fixture('chesscom_headers.pgn'), options(settings)).stored).toBe(1);
  });

  it('stores nothing new when the same file is imported twice', () => {
    const settings = { lichess_username: 'SampleUser' };
    const first = importPgnFile(db, SAMPLE_GAMES, options(settings));
    expect(first).toMatchObject({ found: 5, stored: 5, duplicates: 0, skipped: {} });
    expect(first.storedIds).toHaveLength(5);
    expect(storedGames().filter((game) => game.myColor === 'black')).toHaveLength(2);

    const second = importPgnFile(db, SAMPLE_GAMES, options(settings));
    expect(second).toMatchObject({ found: 5, stored: 0, duplicates: 5, storedIds: [] });
    expect(storedGames()).toHaveLength(5);
  });

  it('reports a mixed file with found, stored, duplicates and skipped by reason', () => {
    const text = [
      ...[0, 1, 2, 3].map((n) => gameText(SAMPLE_GAMES, n)),
      readFileSync(fixture('chess960.pgn'), 'utf8'),
      gameText(fixture('multi_game.pgn'), 1),
    ].join('\n\n');
    const summary = importPgnString(db, text, options({ lichess_username: 'SampleUser' }, 'white'));
    expect(summary).toMatchObject({
      found: 6,
      stored: 4,
      duplicates: 0,
      skipped: { variant: 1, parse_error: 1 },
    });
  });

  it('identifies a manual game by its moves, players and date', () => {
    const base = parsePgnString(gameText(fixture('multi_game.pgn'), 0))[0];
    const otherDate = parsePgnString(
      gameText(fixture('multi_game.pgn'), 0).replace('2026.09.01', '2026.09.03'),
    )[0];
    const noHeaders = parsePgnString('1. e4 e5 *')[0];
    if (!base?.ok || !otherDate?.ok || !noHeaders?.ok) throw new Error('expected parsed games');
    expect(manualGameFingerprint(base.game)).toBe(manualGameFingerprint(base.game));
    expect(manualGameFingerprint(base.game)).not.toBe(manualGameFingerprint(otherDate.game));
    expect(manualGameFingerprint(noHeaders.game)).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('platform game import', () => {
  const lichessPgn = readFileSync(fixture('lichess_headers.pgn'), 'utf8');
  const platformGame = (patch: Partial<PlatformGame> = {}): PlatformGame => ({
    source: 'lichess',
    externalId: 'Gp4nT0oA',
    pgn: lichessPgn,
    timeControl: 'rapid',
    rated: true,
    ...patch,
  });

  it('stores a rated game under the platform id with the platform category', () => {
    const summary = importPlatformGames(
      db,
      [platformGame({ timeControl: 'classical' })],
      options(),
    );
    expect(summary.stored).toBe(1);
    const [game] = db.select().from(games).where(eq(games.externalId, 'Gp4nT0oA')).all();
    expect(game).toMatchObject({ source: 'lichess', timeControl: 'classical', myColor: 'white' });
  });

  it('skips an unrated game', () => {
    const summary = importPlatformGames(db, [platformGame({ rated: false })], options());
    expect(summary.skipped).toEqual({ unrated: 1 });
  });

  it('skips a blitz game when only rapid and classical are configured', () => {
    const summary = importPlatformGames(db, [platformGame({ timeControl: 'blitz' })], options());
    expect(summary.skipped).toEqual({ time_control: 1 });
  });

  it('counts a game seen before as a duplicate, per platform', () => {
    importPlatformGames(db, [platformGame()], options());
    const again = importPlatformGames(
      db,
      [platformGame(), platformGame({ source: 'chesscom' })],
      options(),
    );
    expect(again).toMatchObject({ found: 2, stored: 1, duplicates: 1 });
  });

  it('reports a game without PGN by its position in the list', () => {
    const summary = importPlatformGames(
      db,
      [platformGame(), platformGame({ externalId: 'empty', pgn: '' })],
      options(),
    );
    expect(summary.skippedGames).toEqual([
      { index: 1, reason: 'parse_error', detail: 'No game in PGN' },
    ]);
  });
});
