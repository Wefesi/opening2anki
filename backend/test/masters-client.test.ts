import { delay, HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Secret } from '../src/config.js';
import { OpeningBookUnavailable } from '../src/opening_book/base.js';
import { MastersClient, type MastersClientOptions } from '../src/opening_book/masters_client.js';

const BASE = 'http://explorer.test';
const START_KEY = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
const BODY = {
  white: 10,
  draws: 5,
  black: 3,
  moves: [{ uci: 'e2e4', san: 'e4', white: 10, draws: 5, black: 3, averageRating: 2400 }],
};

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** Fake clock: `sleep` advances time instantly and records each wait. */
let clock: number;
let sleeps: number[];
/** Time of each request as seen by the fake clock, with its headers and URL. */
let requests: { at: number; url: URL; authorization: string | null }[];

beforeEach(() => {
  clock = 0;
  sleeps = [];
  requests = [];
});

function client(options: Partial<MastersClientOptions> = {}): MastersClient {
  return new MastersClient({
    baseUrl: BASE,
    now: () => clock,
    sleep: async (ms) => {
      sleeps.push(ms);
      clock += ms;
    },
    ...options,
  });
}

/** Answers requests in order with the given responses; the last one repeats. */
function respond(...responses: (() => Response | Promise<Response>)[]) {
  server.use(
    http.get(`${BASE}/masters`, ({ request }) => {
      requests.push({
        at: clock,
        url: new URL(request.url),
        authorization: request.headers.get('authorization'),
      });
      const next = responses[Math.min(requests.length - 1, responses.length - 1)];
      return next?.() ?? HttpResponse.json(BODY);
    }),
  );
}

const ok = () => HttpResponse.json(BODY);
const status = (code: number) => () => new HttpResponse(null, { status: code });

describe('MastersClient', () => {
  it('queries the Masters endpoint with the full FEN and returns the raw JSON', async () => {
    respond(ok);
    const body = await client().fetchPosition(START_KEY);
    expect(JSON.parse(body)).toEqual(BODY);
    expect(requests).toHaveLength(1);
    const url = requests[0]?.url;
    expect(url?.pathname).toBe('/masters');
    expect(url?.searchParams.get('fen')).toBe(`${START_KEY} 0 1`);
    expect(url?.searchParams.get('moves')).toBe('20');
    expect(url?.searchParams.get('topGames')).toBe('0');
  });

  it('sends the token as bearer authorization when configured', async () => {
    respond(ok);
    await client({ token: new Secret('lip_secret') }).fetchPosition(START_KEY);
    expect(requests[0]?.authorization).toBe('Bearer lip_secret');
  });

  it('sends no authorization without a token', async () => {
    respond(ok);
    await client({ baseUrl: `${BASE}/` }).fetchPosition(START_KEY);
    expect(requests[0]?.authorization).toBeNull();
  });

  it('retries after HTTP 429 no earlier than 60 seconds later', async () => {
    respond(status(429), ok);
    await expect(client().fetchPosition(START_KEY)).resolves.toContain('e2e4');
    expect(requests).toHaveLength(2);
    expect((requests[1]?.at ?? 0) - (requests[0]?.at ?? 0)).toBeGreaterThanOrEqual(60_000);
  });

  it('gives up after three rate-limited tries', async () => {
    respond(status(429));
    await expect(client().fetchPosition(START_KEY)).rejects.toThrow(OpeningBookUnavailable);
    expect(requests).toHaveLength(3);
    expect(sleeps).toEqual([60_000, 60_000]);
  });

  it('retries server errors with exponential backoff', async () => {
    respond(status(502), status(503), ok);
    await expect(client().fetchPosition(START_KEY)).resolves.toContain('e2e4');
    expect(requests).toHaveLength(3);
    expect(sleeps).toEqual([1000, 2000]);
  });

  it('reports the service as unavailable after three server errors', async () => {
    respond(status(500));
    const error = await client()
      .fetchPosition(START_KEY)
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(OpeningBookUnavailable);
    expect((error as Error).message).toContain('HTTP 500');
    expect(requests).toHaveLength(3);
  });

  it('retries network errors', async () => {
    respond(() => HttpResponse.error(), ok);
    await expect(client().fetchPosition(START_KEY)).resolves.toContain('e2e4');
    expect(requests).toHaveLength(2);
  });

  it('retries timeouts and then fails', async () => {
    respond(async () => {
      await delay('infinite');
      return ok();
    });
    const error = await client({ timeoutMs: 10 })
      .fetchPosition(START_KEY)
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(OpeningBookUnavailable);
    expect((error as Error).message).toContain('timed out');
    expect(requests).toHaveLength(3);
  });

  it('does not retry a client error', async () => {
    respond(status(400));
    await expect(client().fetchPosition(START_KEY)).rejects.toThrow(/HTTP 400/);
    expect(requests).toHaveLength(1);
  });

  it('rejects an answer that is not Masters data', async () => {
    respond(() => HttpResponse.text('<html>maintenance</html>'));
    await expect(client().fetchPosition(START_KEY)).rejects.toThrow(/unexpected response/);
    respond(() => HttpResponse.json({ moves: 'none' }));
    await expect(client().fetchPosition(START_KEY)).rejects.toThrow(OpeningBookUnavailable);
  });

  it('never puts the token into an error message', async () => {
    respond(status(401));
    const error = await client({ token: new Secret('lip_secret') })
      .fetchPosition(START_KEY)
      .catch((e: unknown) => e);
    expect(String(error)).not.toContain('lip_secret');
  });

  it('runs one request at a time with at least 250 ms between starts', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    server.use(
      http.get(`${BASE}/masters`, async () => {
        requests.push({ at: clock, url: new URL(BASE), authorization: null });
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await delay(5);
        inFlight--;
        return ok();
      }),
    );
    const masters = client();
    await Promise.all([
      masters.fetchPosition(START_KEY),
      masters.fetchPosition(START_KEY),
      masters.fetchPosition(START_KEY),
    ]);
    expect(maxInFlight).toBe(1);
    expect(requests.map((r) => r.at)).toEqual([0, 250, 500]);
  });

  it('keeps serving after a failed lookup', async () => {
    respond(status(400), ok);
    const masters = client();
    await expect(masters.fetchPosition(START_KEY)).rejects.toThrow(OpeningBookUnavailable);
    await expect(masters.fetchPosition(START_KEY)).resolves.toContain('e2e4');
  });
});
