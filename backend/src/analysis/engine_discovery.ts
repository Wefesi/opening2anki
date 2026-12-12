import { accessSync, constants, statSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';

/** No Stockfish executable was found at the configured path or on PATH. */
export class EngineNotFound extends Error {
  override name = 'EngineNotFound';
}

const HELP =
  'Install Stockfish and set STOCKFISH_PATH in backend/.env to the executable, or add its folder to PATH (see the README).';

/**
 * Resolves the Stockfish executable: a configured path (anything with a folder part) must point
 * to an executable file; a bare name such as the default `stockfish` is looked up on PATH, on
 * Windows with the extensions from `PATHEXT` (so `stockfish.exe` is found).
 */
export function findStockfish(
  configured: string,
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform,
): string {
  const name = configured.trim();
  if (name.includes('/') || name.includes('\\') || isAbsolute(name)) {
    const path = resolve(name);
    if (isExecutable(path, platform)) return path;
    throw new EngineNotFound(`Stockfish not found at "${path}" (STOCKFISH_PATH). ${HELP}`);
  }
  const found = lookupOnPath(name, env, platform);
  if (found !== undefined) return found;
  throw new EngineNotFound(`Stockfish ("${name}") was not found on PATH. ${HELP}`);
}

function lookupOnPath(
  name: string,
  env: NodeJS.ProcessEnv,
  platform: NodeJS.Platform,
): string | undefined {
  const windows = platform === 'win32';
  const pathValue = envValue(env, 'PATH', windows) ?? '';
  const dirs = pathValue
    .split(windows ? ';' : ':')
    .map((dir) => (windows ? dir.replaceAll('"', '') : dir).trim())
    .filter((dir) => dir !== '');
  const extensions = windows ? windowsExtensions(name, env) : [''];
  for (const dir of dirs) {
    for (const extension of extensions) {
      const candidate = join(dir, name + extension);
      if (isExecutable(candidate, platform)) return candidate;
    }
  }
  return undefined;
}

/**
 * Extensions to try on Windows: none if the name already carries one from `PATHEXT`. Only
 * `.exe` and `.com` are used, since batch files (`.bat`, `.cmd`) cannot be spawned without a
 * shell.
 */
function windowsExtensions(name: string, env: NodeJS.ProcessEnv): string[] {
  const pathExt = (envValue(env, 'PATHEXT', true) ?? '.COM;.EXE')
    .split(';')
    .map((ext) => ext.trim().toLowerCase())
    .filter((ext) => ext === '.exe' || ext === '.com');
  const lower = name.toLowerCase();
  return pathExt.some((ext) => lower.endsWith(ext)) ? [''] : pathExt;
}

/** Environment lookup; on Windows names are case-insensitive (`Path` is common). */
function envValue(
  env: NodeJS.ProcessEnv,
  key: string,
  caseInsensitive: boolean,
): string | undefined {
  if (!caseInsensitive) return env[key];
  const match = Object.keys(env).find((name) => name.toUpperCase() === key);
  return match === undefined ? undefined : env[match];
}

function isExecutable(path: string, platform: NodeJS.Platform): boolean {
  try {
    if (!statSync(path).isFile()) return false;
    if (platform !== 'win32') accessSync(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}
