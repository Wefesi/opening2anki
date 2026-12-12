import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe } from 'vitest';
import { EngineAnalyzer, type EngineAnalyzerOptions } from '../src/analysis/engine_analyzer.js';
import { findStockfish } from '../src/analysis/engine_discovery.js';
import { loadBootstrapSettings } from '../src/config.js';
import type { Db } from '../src/db/client.js';
import { tempDir } from './helpers.js';

/** The Stockfish executable from `STOCKFISH_PATH` / PATH, or undefined when none is installed. */
export const STOCKFISH: string | undefined = (() => {
  try {
    return findStockfish(loadBootstrapSettings().stockfishPath);
  } catch {
    return undefined;
  }
})();

/** `describe` for tests that need a real Stockfish: skipped when none is found. */
export const describeEngine = describe.skipIf(STOCKFISH === undefined);

/** Analyzer on the real Stockfish with one thread (deterministic) and a small hash. */
export function stockfishAnalyzer(db: Db): EngineAnalyzer {
  if (STOCKFISH === undefined) throw new Error('Stockfish not found');
  return new EngineAnalyzer({ command: STOCKFISH, threads: 1, hashMb: 16, db });
}

const FAKE_ENGINE = join(import.meta.dirname, 'fixtures', 'fake_engine.mjs');

export interface FakeEngine {
  options: (overrides?: Partial<EngineAnalyzerOptions>) => EngineAnalyzerOptions;
  /** Commands the fake engines received so far (all processes). */
  commands: () => string[];
  /** Shared counter file of the fake engines. */
  statePath: string;
}

/** The scripted UCI engine in `fixtures/fake_engine.mjs`, run with the current Node.js. */
export function fakeEngine(db: Db, flags: string[] = []): FakeEngine {
  const dir = tempDir();
  const logPath = join(dir, 'commands.log');
  const statePath = join(dir, 'state.json');
  return {
    statePath,
    commands: () =>
      existsSync(logPath) ? readFileSync(logPath, 'utf8').split('\n').filter(Boolean) : [],
    options: (overrides = {}) => ({
      command: process.execPath,
      args: [FAKE_ENGINE, '--log', logPath, '--state', statePath, ...flags],
      threads: 1,
      hashMb: 16,
      db,
      ...overrides,
    }),
  };
}

/** Whether a process with this id is still running. */
export function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
