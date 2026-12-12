import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EngineNotFound, findStockfish } from '../src/analysis/engine_discovery.js';
import { tempDir } from './helpers.js';

const posixOnly = it.skipIf(process.platform === 'win32');

function file(dir: string, name: string, mode = 0o755): string {
  const path = join(dir, name);
  writeFileSync(path, '');
  chmodSync(path, mode);
  return path;
}

describe('findStockfish', () => {
  it('uses a configured path that exists', () => {
    const path = file(tempDir(), 'my-stockfish.exe');
    expect(findStockfish(path, {})).toBe(path);
  });

  it('rejects a configured path that does not exist, naming STOCKFISH_PATH', () => {
    const path = join(tempDir(), 'missing', 'stockfish.exe');
    expect(() => findStockfish(path, {})).toThrow(EngineNotFound);
    expect(() => findStockfish(path, {})).toThrow(/STOCKFISH_PATH/);
  });

  it('rejects a configured path that is a folder', () => {
    const dir = join(tempDir(), 'stockfish');
    mkdirSync(dir);
    expect(() => findStockfish(dir, {})).toThrow(EngineNotFound);
  });

  it('finds stockfish.exe on PATH on Windows via PATHEXT, with case-insensitive env names', () => {
    const empty = tempDir();
    const dir = tempDir();
    const exe = file(dir, 'stockfish.exe');
    const env = { Path: `${empty};"${dir}";`, PathExt: '.COM;.EXE' };
    expect(findStockfish('stockfish', env, 'win32')).toBe(exe);
    expect(findStockfish('stockfish.exe', env, 'win32')).toBe(exe);
  });

  it('skips batch files on Windows, which cannot be spawned without a shell', () => {
    const dir = tempDir();
    file(dir, 'stockfish.cmd');
    const env = { PATH: dir, PATHEXT: '.COM;.EXE;.BAT;.CMD' };
    expect(() => findStockfish('stockfish', env, 'win32')).toThrow(EngineNotFound);
  });

  it('uses the default PATHEXT on Windows when none is set', () => {
    const dir = tempDir();
    const exe = file(dir, 'stockfish.exe');
    expect(findStockfish('stockfish', { PATH: dir }, 'win32')).toBe(exe);
  });

  posixOnly('finds an executable stockfish on PATH on Linux and macOS', () => {
    const dir = tempDir();
    const binary = file(dir, 'stockfish');
    expect(findStockfish('stockfish', { PATH: `/nonexistent:${dir}` }, 'linux')).toBe(binary);
  });

  posixOnly('ignores a stockfish file that is not executable', () => {
    const dir = tempDir();
    file(dir, 'stockfish', 0o644);
    expect(() => findStockfish('stockfish', { PATH: dir }, 'linux')).toThrow(EngineNotFound);
  });

  it('fails with a helpful message when PATH is empty', () => {
    for (const platform of ['win32', 'linux'] as const) {
      expect(() => findStockfish('stockfish', { PATH: '' }, platform)).toThrow(
        /not found on PATH.*STOCKFISH_PATH/,
      );
      expect(() => findStockfish('stockfish', {}, platform)).toThrow(EngineNotFound);
    }
  });
});
