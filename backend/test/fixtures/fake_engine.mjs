// Minimal UCI engine for tests (run with node). Options:
//   --log <file>        append every received command to the file
//   --moves a,b,c       moves of an unrestricted search, best first (default: six start moves)
//   --state <file>      JSON counter file shared by restarted processes (for --crash/--hang-first)
//   --crash-first <n>   the first n searches (over all processes) exit the process
//   --hang-first <n>    the first n searches (over all processes) never answer on their own;
//                       like Stockfish, \quit\ during such a search prints a shallow result first
//   --exit-on-start     exit when receiving `uci`
//   --ignore-quit       keep running after `quit`
// Scores: search number s (per process) and line k give `s * 100 - k * 10`, so tests can tell
// which search a result came from. A shallower line with score -999 precedes each final line.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const args = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};
const log = option('--log');
const state = option('--state');
const moves = (option('--moves') ?? 'e2e4,d2d4,g1f3,c2c4,e2e3,b1c3').split(',');
let multipv = 1;
let searches = 0;
let hanging;

const out = (line) => process.stdout.write(`${line}\n`);

/** Increments a shared counter; true while it stays within the first `limit` searches. */
function within(counter, limit) {
  if (limit === undefined || state === undefined) return false;
  const counts = existsSync(state) ? JSON.parse(readFileSync(state, 'utf8')) : {};
  counts[counter] = (counts[counter] ?? 0) + 1;
  writeFileSync(state, JSON.stringify(counts));
  return counts[counter] <= Number(limit);
}

function go(rest) {
  searches++;
  if (within('crash', option('--crash-first'))) process.exit(3);
  if (within('hang', option('--hang-first'))) {
    hanging = rest;
    return;
  }
  const depth = Number(rest[rest.indexOf('depth') + 1]);
  const restricted = rest.indexOf('searchmoves');
  const candidates = restricted === -1 ? moves : rest.slice(restricted + 1);
  const lines = candidates.slice(0, multipv);
  lines.forEach((move, k) => {
    out(`info depth ${depth - 1} multipv ${k + 1} score cp -999 nodes 1 pv ${move}`);
  });
  lines.forEach((move, k) => {
    const score = searches * 100 - k * 10;
    out(
      `info depth ${depth} seldepth ${depth} multipv ${k + 1} score cp ${score} nodes 1 pv ${move}`,
    );
  });
  out(`bestmove ${lines[0]}`);
}

createInterface({ input: process.stdin }).on('line', (line) => {
  if (log !== undefined) appendFileSync(log, `${line}\n`);
  const [command, ...rest] = line.trim().split(/\s+/);
  switch (command) {
    case 'uci':
      if (args.includes('--exit-on-start')) process.exit(1);
      out('id name FakeEngine');
      out('uciok');
      break;
    case 'isready':
      out('readyok');
      break;
    case 'setoption':
      if (rest[1] === 'MultiPV') multipv = Number(rest[3]);
      break;
    case 'go':
      go(rest);
      break;
    case 'quit':
      if (hanging !== undefined) {
        out('info depth 1 multipv 1 score cp 5 nodes 1 pv a2a3');
        out('bestmove a2a3');
      }
      // Exit once stdout is flushed, so the lines above reach the analyzer.
      if (!args.includes('--ignore-quit')) process.stdout.write('', () => process.exit(0));
  }
});
