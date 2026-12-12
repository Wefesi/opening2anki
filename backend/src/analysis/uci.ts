/** Centipawn value of a forced mate (positive: the side to move mates). */
export const MATE_SCORE_CP = 10_000;

export type UciScore = { kind: 'cp'; value: number } | { kind: 'mate'; value: number };

/** The parts of a UCI `info` line with a score and a principal variation. */
export interface InfoLine {
  depth: number;
  multipv: number;
  score: UciScore;
  /** Set for aspiration-window results (`lowerbound` / `upperbound`), which are not exact. */
  bound?: 'lower' | 'upper';
  /** Principal variation in UCI notation; the first move is the move this line evaluates. */
  pv: string[];
}

/** One evaluated move, scored from the perspective of the side to move. */
export interface ScoredLine {
  /** Move in UCI notation. */
  uci: string;
  scoreCp: number;
  isMate: boolean;
  pv: string[];
}

/** Parses an `info` line; returns undefined for lines without depth, score or PV. */
export function parseInfoLine(line: string): InfoLine | undefined {
  const tokens = line.trim().split(/\s+/);
  if (tokens[0] !== 'info') return undefined;
  let depth: number | undefined;
  let multipv = 1;
  let score: UciScore | undefined;
  let bound: InfoLine['bound'];
  let pv: string[] = [];
  for (let i = 1; i < tokens.length; i++) {
    switch (tokens[i]) {
      case 'depth':
        depth = Number(tokens[++i]);
        break;
      case 'multipv':
        multipv = Number(tokens[++i]);
        break;
      case 'score': {
        const kind = tokens[++i];
        const value = Number(tokens[++i]);
        if ((kind === 'cp' || kind === 'mate') && Number.isInteger(value)) score = { kind, value };
        break;
      }
      case 'lowerbound':
        bound = 'lower';
        break;
      case 'upperbound':
        bound = 'upper';
        break;
      case 'pv':
        pv = tokens.slice(i + 1);
        i = tokens.length;
        break;
      case 'string':
        return undefined;
    }
  }
  if (depth === undefined || !Number.isInteger(depth) || !Number.isInteger(multipv))
    return undefined;
  if (score === undefined || pv.length === 0) return undefined;
  return bound === undefined ? { depth, multipv, score, pv } : { depth, multipv, score, bound, pv };
}

/**
 * Converts a UCI score (already from the side to move) into centipawns: `mate N` with N > 0
 * means the side to move mates (+10000), N <= 0 that it gets mated (-10000).
 */
export function scoreToCp(score: UciScore): { scoreCp: number; isMate: boolean } {
  if (score.kind === 'cp') return { scoreCp: score.value, isMate: false };
  return { scoreCp: score.value > 0 ? MATE_SCORE_CP : -MATE_SCORE_CP, isMate: true };
}

/**
 * Final result of a search from its `info` lines: per `multipv` index the deepest exact line
 * (a later line wins at equal depth), ordered best first.
 */
export function collectLines(infos: readonly InfoLine[]): ScoredLine[] {
  const best = new Map<number, InfoLine>();
  for (const info of infos) {
    if (info.bound !== undefined) continue;
    const current = best.get(info.multipv);
    if (current === undefined || info.depth >= current.depth) best.set(info.multipv, info);
  }
  return [...best.values()]
    .sort((a, b) => a.multipv - b.multipv)
    .map((info) => ({ uci: info.pv[0] as string, ...scoreToCp(info.score), pv: info.pv }))
    .sort((a, b) => b.scoreCp - a.scoreCp);
}

/** Centipawn loss of a played move against a reference move: never below zero. */
export function centipawnLoss(referenceCp: number, playedCp: number): number {
  return Math.max(0, referenceCp - playedCp);
}
