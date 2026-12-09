import { describe, expect, it } from 'vitest';
import {
  checkEligibility,
  type EligibilityInput,
  headerSkipReason,
  userMoveCount,
} from '../src/importer/eligibility.js';
import { determineUserColor, extractMetadata, opponentOf } from '../src/importer/metadata.js';
import { loadOpeningCatalogue } from '../src/importer/opening_names.js';
import { type ParsedGame, parsePgnFile, parsePgnString } from '../src/importer/pgn_parser.js';
import { categoriseTimeControl } from '../src/importer/time_control.js';
import { fixture } from './helpers.js';

const catalogue = loadOpeningCatalogue();

function parsed(result: ReturnType<typeof parsePgnString>[number] | undefined): ParsedGame {
  if (result?.ok !== true) throw new Error('expected a parsed game');
  return result.game;
}

describe('extractMetadata', () => {
  it('reads a Lichess header set', () => {
    const game = parsed(parsePgnFile(fixture('lichess_headers.pgn'))[0]);
    expect(extractMetadata(game, catalogue, 30)).toEqual({
      white: 'Alice',
      black: 'giuoco_fan',
      result: '1-0',
      playedAt: '2026-11-12T20:05:31.000Z',
      siteUrl: 'https://lichess.org/Gp4nT0oA',
      timeControlRaw: '600+5',
      eco: 'C54',
      openingName: 'Italian Game: Classical Variation, Giuoco Pianissimo',
    });
  });

  it('reads a Chess.com header set, with the game link from the Link header', () => {
    const game = parsed(parsePgnFile(fixture('chesscom_headers.pgn'))[0]);
    expect(extractMetadata(game, catalogue, 30)).toEqual({
      white: 'giuoco_fan',
      black: 'Alice',
      result: '0-1',
      playedAt: '2026-11-13T07:44:10.000Z',
      siteUrl: 'https://www.chess.com/game/live/147100223344',
      timeControlRaw: '600',
      eco: 'C54',
      openingName: 'Italian Game: Classical Variation, Giuoco Pianissimo',
    });
  });

  it('falls back to the Date header and leaves unknown values empty', () => {
    const game = parsed(parsePgnFile(fixture('multi_game.pgn'))[0]);
    const metadata = extractMetadata(game, catalogue, 30);
    expect(metadata.playedAt).toBe('2026-09-01T00:00:00.000Z');
    expect(metadata.siteUrl).toBeNull();
    expect(metadata.timeControlRaw).toBeNull();

    const bare = parsed(
      parsePgnString('[White "?"]\n[Date "2026.??.??"]\n[Result "draw"]\n\n1. e4 *')[0],
    );
    expect(extractMetadata(bare, catalogue, 30)).toMatchObject({
      white: null,
      black: null,
      result: '*',
      playedAt: null,
    });
    const badTime = parsed(
      parsePgnString('[UTCDate "2026.02.30"]\n[UTCTime "25:00:00"]\n\n1. e4 *')[0],
    );
    expect(extractMetadata(badTime, catalogue, 30).playedAt).toBeNull();
  });
});

describe('determineUserColor', () => {
  const players = { white: 'Alice', black: 'bob' };

  it('finds the user as White', () => {
    expect(determineUserColor(players, ['alice', ''])).toBe('white');
  });

  it('finds the user as Black, case-insensitively', () => {
    expect(determineUserColor({ white: 'carol', black: 'alice' }, ['', 'Alice'])).toBe('black');
  });

  it('uses an explicit colour over the username match', () => {
    expect(determineUserColor(players, ['alice'], 'black')).toBe('black');
  });

  it('returns null when no username matches and no colour is given', () => {
    expect(determineUserColor(players, ['dave', ''])).toBeNull();
    expect(determineUserColor({ white: null, black: null }, [''])).toBeNull();
  });

  it('names the opponent from the user point of view', () => {
    expect(opponentOf(players, 'white')).toBe('bob');
    expect(opponentOf(players, 'black')).toBe('Alice');
  });
});

describe('categoriseTimeControl', () => {
  it.each([
    ['29', 'ultrabullet'],
    ['30', 'bullet'],
    ['179', 'bullet'],
    ['180', 'blitz'],
    ['479', 'blitz'],
    ['480', 'rapid'],
    ['1499', 'rapid'],
    ['1500', 'classical'],
    ['600+5', 'rapid'],
    ['180+2', 'blitz'],
    ['0+1', 'bullet'],
    ['5400+30', 'classical'],
  ])('%s -> %s', (header, category) => {
    expect(categoriseTimeControl(header)).toBe(category);
  });

  it('treats "-" and daily games as correspondence', () => {
    expect(categoriseTimeControl('-')).toBe('correspondence');
    expect(categoriseTimeControl('1/86400')).toBe('correspondence');
  });

  it('treats a missing or unreadable header as unknown', () => {
    expect(categoriseTimeControl(undefined)).toBe('unknown');
    expect(categoriseTimeControl('?')).toBe('unknown');
    expect(categoriseTimeControl(' ')).toBe('unknown');
    expect(categoriseTimeControl('40/7200:3600')).toBe('unknown');
  });
});

describe('checkEligibility', () => {
  const allowed = ['rapid', 'classical'] as const;
  const eligible: EligibilityInput = {
    headers: { Variant: 'Standard' },
    category: 'rapid',
    userMoveCount: 20,
    platform: { rated: true },
  };
  const check = (patch: Partial<EligibilityInput>) =>
    checkEligibility({ ...eligible, ...patch }, allowed);

  it('accepts a rated platform game in a configured time control', () => {
    expect(check({})).toBeNull();
  });

  it('reports variant', () => {
    expect(check({ headers: { Variant: 'Chess960' } })).toBe('variant');
  });

  it('reports custom_start for a FEN or SetUp header', () => {
    expect(check({ headers: { SetUp: '1', FEN: '8/8/8/8/8/8/8/K6k w - - 0 1' } })).toBe(
      'custom_start',
    );
    expect(check({ headers: { SetUp: '1' } })).toBe('custom_start');
  });

  it('accepts a FEN header with the normal start position', () => {
    expect(
      check({
        headers: {
          Variant: 'From Position',
          FEN: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        },
      }),
    ).toBeNull();
  });

  it('reports correspondence', () => {
    expect(check({ category: 'correspondence' })).toBe('correspondence');
  });

  it('reports unrated platform games', () => {
    expect(check({ platform: { rated: false } })).toBe('unrated');
  });

  it('reports platform games outside the configured time controls', () => {
    expect(check({ category: 'blitz' })).toBe('time_control');
    expect(check({ category: 'unknown' })).toBe('time_control');
  });

  it('reports too_short below 5 own moves', () => {
    expect(check({ userMoveCount: 4 })).toBe('too_short');
    expect(check({ userMoveCount: 5 })).toBeNull();
  });

  it('reports the first failing rule', () => {
    expect(
      check({ headers: { Variant: 'Atomic' }, category: 'correspondence', userMoveCount: 0 }),
    ).toBe('variant');
    expect(check({ platform: { rated: false }, category: 'blitz' })).toBe('unrated');
  });

  it('exempts manual imports from the rated and time-control rules', () => {
    const { platform: _, ...manual } = eligible;
    expect(checkEligibility({ ...manual, category: 'blitz' }, allowed)).toBeNull();
    expect(checkEligibility({ ...manual, category: 'unknown' }, allowed)).toBeNull();
  });

  it('checks header rules on their own', () => {
    expect(headerSkipReason({})).toBeNull();
    expect(headerSkipReason({ Variant: '' })).toBeNull();
  });

  it('counts own moves by colour', () => {
    expect(userMoveCount(5, 'white')).toBe(3);
    expect(userMoveCount(5, 'black')).toBe(2);
  });
});
