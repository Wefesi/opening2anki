import { z } from 'zod';
import type { Secret } from '../config.js';
import { toFullFen } from '../positions.js';
import { OpeningBookUnavailable } from './base.js';

/** Part of the Masters database answer that opening2anki reads; other fields are kept as is. */
export const mastersResponseSchema = z.object({
  white: z.number().int().nonnegative(),
  draws: z.number().int().nonnegative(),
  black: z.number().int().nonnegative(),
  moves: z.array(
    z.object({
      uci: z.string().min(1),
      san: z.string().min(1),
      white: z.number().int().nonnegative(),
      draws: z.number().int().nonnegative(),
      black: z.number().int().nonnegative(),
    }),
  ),
});

export type MastersResponse = z.infer<typeof mastersResponseSchema>;

export interface MastersClientOptions {
  /** Base URL of the explorer (bootstrap setting `MASTERS_EXPLORER_URL`). */
  baseUrl: string;
  /** Lichess API token, sent as bearer authorization when set. */
  token?: Secret | undefined;
  /** Waits the given milliseconds; injectable for tests. */
  sleep?: (ms: number) => Promise<void>;
  /** Current time in milliseconds; injectable for tests. */
  now?: () => number;
  /** Minimum time between two request starts. Default 250 ms (about 4 requests per second). */
  minIntervalMs?: number;
  /** Timeout of a single request. Default 10 s. */
  timeoutMs?: number;
  /** Attempts per lookup, including the first. Default 3. */
  maxTries?: number;
  /** Wait after HTTP 429. Default 60 s. */
  rateLimitWaitMs?: number;
  /** First backoff after a transient failure, doubled on each further try. Default 1 s. */
  backoffMs?: number;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

type Attempt =
  | { kind: 'ok'; body: string }
  | { kind: 'rate_limited'; reason: string }
  | { kind: 'transient'; reason: string }
  | { kind: 'fatal'; reason: string };

/**
 * HTTP client for the Lichess Masters database. Requests run one at a time with a minimum gap
 * between them. HTTP 429 waits 60 s before the next try, timeouts, network errors and server
 * errors back off exponentially; after the last try the lookup rejects with
 * {@link OpeningBookUnavailable}.
 */
export class MastersClient {
  readonly #baseUrl: string;
  readonly #token: Secret | undefined;
  readonly #sleep: (ms: number) => Promise<void>;
  readonly #now: () => number;
  readonly #minIntervalMs: number;
  readonly #timeoutMs: number;
  readonly #maxTries: number;
  readonly #rateLimitWaitMs: number;
  readonly #backoffMs: number;
  #queue: Promise<unknown> = Promise.resolve();
  #lastStart: number | undefined;

  constructor(options: MastersClientOptions) {
    this.#baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.#token = options.token;
    this.#sleep = options.sleep ?? defaultSleep;
    this.#now = options.now ?? Date.now;
    this.#minIntervalMs = options.minIntervalMs ?? 250;
    this.#timeoutMs = options.timeoutMs ?? 10_000;
    this.#maxTries = options.maxTries ?? 3;
    this.#rateLimitWaitMs = options.rateLimitWaitMs ?? 60_000;
    this.#backoffMs = options.backoffMs ?? 1000;
  }

  /**
   * Fetches the Masters answer for a normalised position and returns the response body as JSON
   * text, after checking that it has the expected shape.
   */
  fetchPosition(key: string): Promise<string> {
    const run = this.#queue.then(() => this.#lookup(key));
    this.#queue = run.catch(() => undefined);
    return run;
  }

  async #lookup(key: string): Promise<string> {
    let reason = '';
    for (let attempt = 1; attempt <= this.#maxTries; attempt++) {
      const result = await this.#attempt(key);
      if (result.kind === 'ok') return result.body;
      reason = result.reason;
      if (result.kind === 'fatal' || attempt === this.#maxTries) break;
      await this.#sleep(
        result.kind === 'rate_limited'
          ? this.#rateLimitWaitMs
          : this.#backoffMs * 2 ** (attempt - 1),
      );
    }
    throw new OpeningBookUnavailable(`Masters database lookup failed: ${reason}`);
  }

  async #attempt(key: string): Promise<Attempt> {
    await this.#waitForSlot();
    const url = new URL(`${this.#baseUrl}/masters`);
    url.searchParams.set('fen', toFullFen(key));
    url.searchParams.set('moves', '20');
    url.searchParams.set('topGames', '0');
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (this.#token !== undefined) headers.Authorization = `Bearer ${this.#token.reveal()}`;

    let response: Response;
    let body: string;
    try {
      response = await fetch(url, { headers, signal: AbortSignal.timeout(this.#timeoutMs) });
      body = await response.text();
    } catch (error) {
      const name = error instanceof Error ? error.name : 'Error';
      return {
        kind: 'transient',
        reason: name === 'TimeoutError' ? 'request timed out' : 'network error',
      };
    }
    if (response.status === 429) return { kind: 'rate_limited', reason: 'HTTP 429' };
    if (response.status >= 500) return { kind: 'transient', reason: `HTTP ${response.status}` };
    if (!response.ok) return { kind: 'fatal', reason: `HTTP ${response.status}` };
    try {
      mastersResponseSchema.parse(JSON.parse(body));
    } catch {
      return { kind: 'fatal', reason: 'unexpected response' };
    }
    return { kind: 'ok', body };
  }

  async #waitForSlot(): Promise<void> {
    if (this.#lastStart !== undefined) {
      const wait = this.#lastStart + this.#minIntervalMs - this.#now();
      if (wait > 0) await this.#sleep(wait);
    }
    this.#lastStart = this.#now();
  }
}
