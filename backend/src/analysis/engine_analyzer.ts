import { type ChildProcessWithoutNullStreams, spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import type { BootstrapSettings } from '../config.js';
import type { Db } from '../db/client.js';
import { engineCache } from '../db/schema.js';
import { normalise, toFullFen } from '../positions.js';
import { findStockfish } from './engine_discovery.js';
import { collectLines, type InfoLine, parseInfoLine, type ScoredLine } from './uci.js';

/** The engine failed again after one restart, or could not be started. */
export class EngineFailure extends Error {
  override name = 'EngineFailure';
}

/** Internal: the engine process died or did not answer in time; triggers one restart. */
class EngineCrash extends Error {
  override name = 'EngineCrash';
}

/** An evaluated move, scored from the perspective of the side to move. */
export interface EngineLine extends ScoredLine {
  /** Move in SAN. */
  san: string;
}

/** Evaluation of a position from the perspective of the side to move. */
export interface PositionEval {
  scoreCp: number;
  isMate: boolean;
  /** Best move in UCI notation. */
  bestMove: string;
  bestMoveSan: string;
  /** Principal variation in UCI notation. */
  pv: string[];
}

export interface SearchOptions {
  /** Number of lines of an unrestricted search (default 1); ignored when `searchmoves` is set. */
  multipv?: number;
  /** Restricts the search to these moves (UCI or SAN); all of them are evaluated. */
  searchmoves?: readonly string[];
}

export interface PlayedMoveEvaluation {
  /** All evaluated moves of the one search, best first, including the played move. */
  lines: EngineLine[];
  played: EngineLine;
}

export interface EngineAnalyzerOptions {
  /** Engine executable (already resolved, see {@link findStockfish}). */
  command: string;
  args?: readonly string[];
  threads: number;
  hashMb: number;
  /** Database holding the `engine_cache` table. */
  db: Db;
  /** Time limit per search; generous by default, scaled with the depth. */
  searchTimeoutMs?: (depth: number) => number;
  /** Time limit for the UCI handshake and `isready`. */
  startTimeoutMs?: number;
  /** How long `stop()` waits after `quit` before killing the process. */
  stopGraceMs?: number;
  now?: () => Date;
}

/** Number of lines of an unrestricted search in {@link EngineAnalyzer.evaluateWithPlayed}. */
export const TOP_LINES = 5;

export const defaultSearchTimeoutMs = (depth: number) => 30_000 + 5_000 * depth;

const cachedLinesSchema = z.array(
  z.object({
    uci: z.string(),
    san: z.string(),
    scoreCp: z.number().int(),
    isMate: z.boolean(),
    pv: z.array(z.string()),
  }),
);

interface Waiter {
  done: (line: string) => boolean;
  onLine: ((line: string) => void) | undefined;
  resolve: () => void;
  reject: (error: Error) => void;
}

/** One running engine process speaking UCI over stdin/stdout. */
class UciProcess {
  readonly #child: ChildProcessWithoutNullStreams;
  readonly #closed: Promise<void>;
  #waiter: Waiter | undefined;
  #exitError: Error | undefined;

  constructor(command: string, args: readonly string[]) {
    this.#child = spawn(command, args, { stdio: 'pipe', windowsHide: true });
    // Writes after an exit fail with EPIPE; the close handler reports the failure.
    this.#child.stdin.on('error', () => {});
    this.#child.stderr.resume();
    this.#closed = new Promise((resolve) => {
      const finish = (error: Error) => {
        this.#exitError ??= error;
        const waiter = this.#waiter;
        this.#waiter = undefined;
        waiter?.reject(this.#exitError);
        resolve();
      };
      this.#child.once('close', (code, signal) =>
        finish(new EngineCrash(`Engine exited (code ${code}, signal ${signal})`)),
      );
      // 'error' also fires for a failed kill of a running process; only a failed spawn (no pid)
      // means the engine is gone. A running process is reported by 'close'.
      this.#child.on('error', (error) => {
        if (this.#child.pid === undefined) {
          finish(new EngineCrash(`Engine could not run: ${error.message}`, { cause: error }));
        }
      });
    });
    createInterface({ input: this.#child.stdout }).on('line', (line) => this.#onLine(line));
  }

  static async open(
    command: string,
    args: readonly string[],
    settings: { threads: number; hashMb: number; timeoutMs: number },
  ): Promise<UciProcess> {
    const proc = new UciProcess(command, args);
    try {
      proc.send('uci');
      await proc.until((line) => line.trim() === 'uciok', settings.timeoutMs);
      proc.send(`setoption name Threads value ${settings.threads}`);
      proc.send(`setoption name Hash value ${settings.hashMb}`);
      await proc.ready(settings.timeoutMs);
      return proc;
    } catch (error) {
      await proc.kill();
      throw error;
    }
  }

  get pid(): number | undefined {
    return this.#child.pid;
  }

  send(command: string): void {
    if (this.#exitError === undefined) this.#child.stdin.write(`${command}\n`);
  }

  /** Waits for `readyok` after `isready`. */
  async ready(timeoutMs: number): Promise<void> {
    this.send('isready');
    await this.until((line) => line.trim() === 'readyok', timeoutMs);
  }

  /** Resolves on the first line for which `done` is true; `onLine` sees every line before. */
  until(
    done: (line: string) => boolean,
    timeoutMs: number,
    onLine?: (line: string) => void,
  ): Promise<void> {
    if (this.#exitError !== undefined) return Promise.reject(this.#exitError);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#waiter = undefined;
        reject(new EngineCrash(`Engine did not answer within ${timeoutMs} ms`));
      }, timeoutMs);
      this.#waiter = {
        done,
        onLine,
        resolve: () => {
          clearTimeout(timer);
          resolve();
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      };
    });
  }

  /** Sends `quit` and kills the process if it is still running after the grace period. */
  async close(graceMs: number): Promise<void> {
    if (this.#exitError !== undefined) return this.#closed;
    this.send('quit');
    const timer = setTimeout(() => this.#child.kill(), graceMs);
    await this.#closed;
    clearTimeout(timer);
  }

  /** Rejects the pending wait, so later output (e.g. a `bestmove` after `quit`) is ignored. */
  abort(error: Error): void {
    const waiter = this.#waiter;
    this.#waiter = undefined;
    waiter?.reject(error);
  }

  async kill(): Promise<void> {
    if (this.#exitError === undefined) this.#child.kill();
    await this.#closed;
  }

  #onLine(line: string): void {
    const waiter = this.#waiter;
    if (waiter === undefined) return;
    waiter.onLine?.(line);
    if (waiter.done(line)) {
      this.#waiter = undefined;
      waiter.resolve();
    }
  }
}

/**
 * Stockfish wrapper for a processing run: one engine process, one search at a time (requests are
 * queued). Callers use `start()` / `stop()` with `try/finally`. All scores are from the side to
 * move of the analysed position. Every search goes through the persistent `engine_cache`, so an
 * identical search is never run twice, also across runs. A crashed or hanging engine is restarted
 * once per call; a second failure rejects that call with {@link EngineFailure}.
 */
export class EngineAnalyzer {
  readonly #options: EngineAnalyzerOptions;
  #proc: UciProcess | undefined;
  #started = false;
  #starting: Promise<void> | undefined;
  #game: string | undefined;
  #queue: Promise<unknown> = Promise.resolve();

  constructor(options: EngineAnalyzerOptions) {
    this.#options = options;
  }

  /** Process id of the running engine (for diagnostics and tests). */
  get pid(): number | undefined {
    return this.#proc?.pid;
  }

  /** Starts the engine; concurrent calls share one start. */
  start(): Promise<void> {
    if (this.#started) return Promise.resolve();
    this.#starting ??= this.#open()
      .then((proc) => {
        this.#proc = proc;
        this.#started = true;
      })
      .finally(() => {
        this.#starting = undefined;
      });
    return this.#starting;
  }

  /**
   * Stops the engine. A running search is rejected first: on `quit` Stockfish ends the search
   * early and still prints `bestmove`, and that shallower result must not be cached.
   */
  async stop(): Promise<void> {
    this.#started = false;
    this.#game = undefined;
    const proc = this.#proc;
    this.#proc = undefined;
    proc?.abort(new EngineFailure('Engine is not running; it was stopped during the search'));
    await proc?.close(this.#options.stopGraceMs ?? 1_000);
  }

  /**
   * Announces the game the next searches belong to. `ucinewgame` (which clears the hash table)
   * is sent only when the game changes, so searches within one game reuse the hash.
   */
  newGame(gameId: string): Promise<void> {
    return this.#exclusive(async () => {
      if (this.#game === gameId) return;
      await this.#withRecovery(async (proc) => {
        proc.send('ucinewgame');
        await proc.ready(this.#startTimeoutMs());
      });
      this.#game = gameId;
    });
  }

  /** Evaluation of the position with its best move. */
  async analyse(fen: string, depth: number): Promise<PositionEval> {
    const [best] = await this.cachedSearch(fen, depth);
    if (best === undefined) throw new EngineFailure('Engine returned no evaluation');
    return {
      scoreCp: best.scoreCp,
      isMate: best.isMate,
      bestMove: best.uci,
      bestMoveSan: best.san,
      pv: best.pv,
    };
  }

  /** The best `n` moves (fewer if the position has fewer legal moves), best first. */
  topMoves(fen: string, depth: number, n: number): Promise<EngineLine[]> {
    return this.cachedSearch(fen, depth, { multipv: n });
  }

  /** The candidate moves (UCI or SAN) ordered by their evaluation, best first. */
  async rankMoves(
    fen: string,
    depth: number,
    candidates: readonly string[],
  ): Promise<EngineLine[]> {
    if (candidates.length === 0) throw new Error('rankMoves needs at least one candidate');
    return this.cachedSearch(fen, depth, { searchmoves: candidates });
  }

  /**
   * Reference moves and the played move from ONE search, so their scores are comparable. With
   * candidates (book mode) the search is restricted to the candidates plus the played move;
   * without, an unrestricted top-5 search is used, and if the played move is not among them a
   * second search over those five plus the played move replaces it entirely.
   */
  async evaluateWithPlayed(
    fen: string,
    depth: number,
    candidates: readonly string[] | undefined,
    played: string,
  ): Promise<PlayedMoveEvaluation> {
    const playedUci = toUci(normalise(fen), played);
    let lines: EngineLine[];
    if (candidates !== undefined) {
      lines = await this.cachedSearch(fen, depth, { searchmoves: [...candidates, playedUci] });
    } else {
      lines = await this.topMoves(fen, depth, TOP_LINES);
      if (!lines.some((line) => line.uci === playedUci)) {
        const searchmoves = [...lines.map((line) => line.uci), playedUci];
        lines = await this.cachedSearch(fen, depth, { searchmoves });
      }
    }
    const playedLine = lines.find((line) => line.uci === playedUci);
    if (playedLine === undefined) throw new EngineFailure(`Engine did not evaluate ${played}`);
    return { lines, played: playedLine };
  }

  /**
   * A search answered from `engine_cache` when the same position (ignoring move counters),
   * depth and searched moves were searched before; otherwise run on the engine and stored.
   */
  async cachedSearch(
    fen: string,
    depth: number,
    options: SearchOptions = {},
  ): Promise<EngineLine[]> {
    const key = normalise(fen);
    const legal = new Chess(toFullFen(key)).moves().length;
    if (legal === 0) throw new Error(`Position has no legal moves: ${key}`);
    if (
      options.multipv !== undefined &&
      !(Number.isInteger(options.multipv) && options.multipv >= 1)
    ) {
      throw new Error(`multipv must be a positive integer, got ${options.multipv}`);
    }
    const searchmoves = [...new Set((options.searchmoves ?? []).map((m) => toUci(key, m)))].sort();
    const multipv =
      searchmoves.length > 0 ? searchmoves.length : Math.min(options.multipv ?? 1, legal);
    const movesKey = searchmoves.length > 0 ? searchmoves.join(' ') : `*${multipv}`;

    const { db } = this.#options;
    const cached = db
      .select({ json: engineCache.resultJson })
      .from(engineCache)
      .where(
        and(
          eq(engineCache.fen, key),
          eq(engineCache.depth, depth),
          eq(engineCache.movesKey, movesKey),
        ),
      )
      .get();
    if (cached !== undefined) return cachedLinesSchema.parse(JSON.parse(cached.json));

    const scored = await this.#search(toFullFen(key), depth, multipv, searchmoves);
    if (scored.length === 0) throw new EngineFailure('Engine returned no evaluation');
    const lines = scored.map((line) => ({ ...line, san: toSan(key, line.uci) }));
    db.insert(engineCache)
      .values({
        fen: key,
        depth,
        movesKey,
        resultJson: JSON.stringify(lines),
        createdAt: (this.#options.now ?? (() => new Date()))().toISOString(),
      })
      .onConflictDoNothing()
      .run();
    return lines;
  }

  #search(
    fen: string,
    depth: number,
    multipv: number,
    searchmoves: readonly string[],
  ): Promise<ScoredLine[]> {
    const timeoutMs = (this.#options.searchTimeoutMs ?? defaultSearchTimeoutMs)(depth);
    const restrict = searchmoves.length > 0 ? ` searchmoves ${searchmoves.join(' ')}` : '';
    return this.#exclusive(() =>
      this.#withRecovery(async (proc) => {
        const infos: InfoLine[] = [];
        proc.send(`position fen ${fen}`);
        proc.send(`setoption name MultiPV value ${multipv}`);
        proc.send(`go depth ${depth}${restrict}`);
        await proc.until(
          (line) => line.startsWith('bestmove'),
          timeoutMs,
          (line) => {
            const info = parseInfoLine(line);
            if (info !== undefined) infos.push(info);
          },
        );
        return collectLines(infos);
      }),
    );
  }

  /** Runs tasks one after another on the single engine process. */
  #exclusive<T>(task: () => Promise<T>): Promise<T> {
    const run = this.#queue.then(task, task);
    this.#queue = run.catch(() => {});
    return run;
  }

  /** Runs a task; after a crash or timeout restarts the engine once and retries. */
  async #withRecovery<T>(task: (proc: UciProcess) => Promise<T>): Promise<T> {
    try {
      return await task(await this.#running());
    } catch (error) {
      if (!(error instanceof EngineCrash)) throw error;
      await this.#discard();
    }
    try {
      return await task(await this.#running());
    } catch (error) {
      if (!(error instanceof EngineCrash)) throw error;
      await this.#discard();
      throw new EngineFailure(`Engine failed after a restart: ${error.message}`, { cause: error });
    }
  }

  /** The engine process, started anew after a failure (the next call gets a fresh engine). */
  async #running(): Promise<UciProcess> {
    if (!this.#started) throw new EngineFailure('Engine is not running; call start() first');
    this.#proc ??= await this.#open();
    return this.#proc;
  }

  async #discard(): Promise<void> {
    const proc = this.#proc;
    this.#proc = undefined;
    await proc?.kill();
  }

  async #open(): Promise<UciProcess> {
    const { command, args = [], threads, hashMb } = this.#options;
    try {
      return await UciProcess.open(command, args, {
        threads,
        hashMb,
        timeoutMs: this.#startTimeoutMs(),
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new EngineFailure(`Engine could not be started (${command}): ${reason}`, {
        cause: error,
      });
    }
  }

  #startTimeoutMs(): number {
    return this.#options.startTimeoutMs ?? 10_000;
  }
}

/** An analyzer for the configured Stockfish; throws `EngineNotFound` if there is none. */
export function createEngineAnalyzer(
  config: Pick<BootstrapSettings, 'stockfishPath' | 'engineThreads' | 'engineHashMb'>,
  db: Db,
  env: NodeJS.ProcessEnv = process.env,
): EngineAnalyzer {
  return new EngineAnalyzer({
    command: findStockfish(config.stockfishPath, env),
    threads: config.engineThreads,
    hashMb: config.engineHashMb,
    db,
  });
}

const UCI_MOVE = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/;

/** chess.js move object for a UCI move, or undefined if the text is not UCI. */
function uciMove(move: string): { from: string; to: string; promotion?: string } | undefined {
  const parts = UCI_MOVE.exec(move);
  if (parts === null) return undefined;
  const [, from = '', to = '', promotion] = parts;
  return promotion === undefined ? { from, to } : { from, to, promotion };
}

/** A legal move (UCI or SAN) in UCI notation; throws for an illegal move. */
export function toUci(fen: string, move: string): string {
  const chess = new Chess(fen.split(' ').length === 4 ? toFullFen(fen) : fen);
  try {
    const made = chess.move(uciMove(move) ?? move);
    return `${made.from}${made.to}${made.promotion ?? ''}`;
  } catch {
    throw new Error(`Illegal move "${move}" in ${fen}`);
  }
}

function toSan(key: string, uci: string): string {
  const chess = new Chess(toFullFen(key));
  const move = uciMove(uci);
  try {
    if (move === undefined) throw new Error('not a UCI move');
    return chess.move(move).san;
  } catch {
    throw new EngineFailure(`Engine returned an illegal move: ${uci}`);
  }
}
