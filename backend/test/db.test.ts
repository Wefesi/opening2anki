import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { type Db, openDatabase } from '../src/db/client.js';
import { initDatabase } from '../src/db/migrate.js';
import { cardMapping, games, openingCache, syncState } from '../src/db/schema.js';
import { sampleGame, tempDir, track } from './helpers.js';

function sampleCard(overrides: Partial<typeof cardMapping.$inferInsert> = {}) {
  return {
    cardHash: 'hash-1',
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq -',
    correctMove: 'c5',
    playedMove: 'f6',
    deviationPly: 2,
    referenceSource: 'book',
    trigger: 'mistake',
    createdAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  } satisfies typeof cardMapping.$inferInsert;
}

describe('openDatabase', () => {
  it('enables foreign keys and WAL journaling', () => {
    const db = track(openDatabase(join(tempDir(), 'pragma.db')));
    expect(db.$client.pragma('foreign_keys', { simple: true })).toBe(1);
    expect(db.$client.pragma('journal_mode', { simple: true })).toBe('wal');
  });
});

describe('core schema', () => {
  let db: Db;

  beforeEach(() => {
    db = track(initDatabase(join(tempDir(), 'core.db')).db);
  });

  it('round-trips a processed game with its analysis outcome', () => {
    const card = db.insert(cardMapping).values(sampleCard()).returning().get();
    const inserted = db
      .insert(games)
      .values(
        sampleGame({
          processed: true,
          processedAt: '2026-12-01T10:05:00.000Z',
          eco: 'B20',
          openingName: 'Sicilian Defence',
          openingOutcome: 'bad_deviation',
          theoryExitPly: 7,
          theoryExitBy: 'opponent',
          mistakePly: 13,
          trigger: 'mistake',
          analysisMs: 1234,
          cardMappingId: card.id,
        }),
      )
      .returning()
      .get();
    const loaded = db.select().from(games).where(eq(games.id, inserted.id)).get();
    expect(loaded).toEqual(inserted);
    expect(loaded).toMatchObject({
      processed: true,
      openingOutcome: 'bad_deviation',
      theoryExitPly: 7,
      theoryExitBy: 'opponent',
      mistakePly: 13,
      trigger: 'mistake',
      cardMappingId: card.id,
      lastError: null,
    });
  });

  it('stores an unprocessed game without outcome and rejects an outcome on it', () => {
    const game = db.insert(games).values(sampleGame()).returning().get();
    expect(game.processed).toBe(false);
    expect(game.openingOutcome).toBeNull();
    expect(() =>
      db
        .insert(games)
        .values(sampleGame({ externalId: 'x', openingOutcome: 'no_mistake' }))
        .run(),
    ).toThrow(/CHECK constraint/);
  });

  it('rejects a duplicate (source, external_id) but allows the same id on another platform', () => {
    db.insert(games)
      .values(sampleGame({ externalId: '42' }))
      .run();
    expect(() =>
      db
        .insert(games)
        .values(sampleGame({ externalId: '42' }))
        .run(),
    ).toThrow(/UNIQUE constraint/);
    db.insert(games)
      .values(sampleGame({ externalId: '42', source: 'chesscom' }))
      .run();
    expect(db.select().from(games).all()).toHaveLength(2);
  });

  it('rejects a duplicate card hash', () => {
    db.insert(cardMapping).values(sampleCard()).run();
    expect(() =>
      db
        .insert(cardMapping)
        .values(sampleCard({ playedMove: 'g5' }))
        .run(),
    ).toThrow(/UNIQUE constraint/);
  });

  it('stores a card as pending until it has an Anki note id', () => {
    const card = db
      .insert(cardMapping)
      .values(sampleCard({ referenceSource: 'engine' }))
      .returning()
      .get();
    expect(card.ankiNoteId).toBeNull();
    expect(card.referenceSource).toBe('engine');
    db.update(cardMapping)
      .set({ ankiNoteId: 1700000000000 })
      .where(eq(cardMapping.id, card.id))
      .run();
    expect(db.select().from(cardMapping).get()?.ankiNoteId).toBe(1700000000000);
  });

  it('links two games to one card that keeps its first source game', () => {
    const a = db
      .insert(games)
      .values(sampleGame({ externalId: 'a' }))
      .returning()
      .get();
    const b = db
      .insert(games)
      .values(sampleGame({ externalId: 'b' }))
      .returning()
      .get();
    const card = db
      .insert(cardMapping)
      .values(sampleCard({ sourceGameId: a.id }))
      .returning()
      .get();
    db.update(games).set({ cardMappingId: card.id }).run();
    const linked = db.select().from(games).where(eq(games.cardMappingId, card.id)).all();
    expect(linked.map((game) => game.id).sort()).toEqual([a.id, b.id].sort());
    expect(db.select().from(cardMapping).all()).toEqual([{ ...card, sourceGameId: a.id }]);
  });

  it('keeps the card with an empty source game when the source game is deleted', () => {
    const game = db.insert(games).values(sampleGame()).returning().get();
    const card = db
      .insert(cardMapping)
      .values(sampleCard({ sourceGameId: game.id }))
      .returning()
      .get();
    db.update(games).set({ cardMappingId: card.id }).run();
    db.delete(games).where(eq(games.id, game.id)).run();
    expect(db.select().from(cardMapping).all()).toEqual([{ ...card, sourceGameId: null }]);
  });

  it('rejects a reference to a missing game', () => {
    expect(() =>
      db
        .insert(cardMapping)
        .values(sampleCard({ sourceGameId: 999 }))
        .run(),
    ).toThrow(/FOREIGN KEY/);
  });

  it('rejects a second opening cache row for the same normalised position', () => {
    const row = {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      masterDataJson: '{"moves":[]}',
      fetchedAt: '2026-12-01T10:00:00.000Z',
    };
    db.insert(openingCache).values(row).run();
    expect(() => db.insert(openingCache).values(row).run()).toThrow(/UNIQUE constraint/);
  });

  it('rejects a duplicate sync cursor for the same account', () => {
    db.insert(syncState).values({ source: 'lichess', username: 'alice' }).run();
    db.insert(syncState).values({ source: 'chesscom', username: 'alice' }).run();
    expect(() =>
      db.insert(syncState).values({ source: 'lichess', username: 'alice' }).run(),
    ).toThrow(/UNIQUE constraint/);
  });
});
