/**
 * Diff coverage: fails when less than the threshold of changed, instrumented lines
 * are covered by tests.
 *
 * Usage:
 *   tsx scripts/diff-coverage.ts --lcov backend/coverage/lcov.info --root backend
 *     [--base origin/main] [--threshold 90] [--diff-file changes.diff]
 *
 * `--root` is the directory the lcov `SF:` paths are relative to. Without `--diff-file`
 * the diff is `git diff -U0 <base>...HEAD -- <root>`.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { isMainModule, writeSummary } from './lib/summary.js';

/** Hit counts per line, per repository-relative file path. */
export type LineCoverage = Map<string, Map<number, number>>;
/** Added line numbers per repository-relative file path. */
export type ChangedLines = Map<string, Set<number>>;

export interface FileResult {
  file: string;
  total: number;
  covered: number;
  uncoveredLines: number[];
}

export interface DiffCoverageResult {
  total: number;
  covered: number;
  /** Percentage of covered changed lines; 100 when no instrumented line changed. */
  percent: number;
  files: FileResult[];
}

const toPosix = (path: string): string => path.replace(/\\/g, '/');

/**
 * Parses lcov text. `mapPath` turns each `SF:` path into a repository-relative path.
 */
export function parseLcov(text: string, mapPath: (sf: string) => string = toPosix): LineCoverage {
  const coverage: LineCoverage = new Map();
  let current: Map<number, number> | undefined;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('SF:')) {
      const file = mapPath(line.slice(3));
      current = coverage.get(file) ?? new Map();
      coverage.set(file, current);
    } else if (line.startsWith('DA:') && current) {
      const [lineNo, hits] = line.slice(3).split(',');
      const n = Number(lineNo);
      const h = Number(hits);
      if (Number.isInteger(n) && Number.isFinite(h)) {
        current.set(n, (current.get(n) ?? 0) + h);
      }
    } else if (line === 'end_of_record') {
      current = undefined;
    }
  }
  return coverage;
}

/** Collects the added lines (new-file line numbers) from a unified diff. */
export function parseUnifiedDiff(text: string): ChangedLines {
  const changed: ChangedLines = new Map();
  let current: Set<number> | undefined;
  let newLine = 0;
  // File headers ("--- a/x", "+++ b/x") only appear between "diff ..." and the first hunk;
  // inside a hunk, "+++ " is an added line whose content starts with "++ ".
  let inHeader = true;
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('diff ')) {
      inHeader = true;
      current = undefined;
      continue;
    }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if (hunk) {
      inHeader = false;
      newLine = Number(hunk[1]);
      continue;
    }
    if (inHeader) {
      if (line.startsWith('+++ ')) {
        const target = line.slice(4).trim();
        if (target === '/dev/null') {
          current = undefined;
        } else {
          const file = toPosix(target.replace(/^b\//, ''));
          current = changed.get(file) ?? new Set();
          changed.set(file, current);
        }
      }
      continue;
    }
    if (!current) continue;
    if (line.startsWith('+')) {
      current.add(newLine);
      newLine += 1;
    } else if (line.startsWith(' ')) {
      newLine += 1;
    }
    // '-' lines and "\ No newline at end of file" do not advance the new-file counter.
  }
  for (const [file, lines] of changed) {
    if (lines.size === 0) changed.delete(file);
  }
  return changed;
}

/** Intersects changed lines with instrumented lines. Files without coverage data are skipped. */
export function computeDiffCoverage(
  changed: ChangedLines,
  coverage: LineCoverage,
): DiffCoverageResult {
  const files: FileResult[] = [];
  let total = 0;
  let covered = 0;
  for (const [file, lines] of [...changed].sort(([a], [b]) => a.localeCompare(b))) {
    const fileCoverage = coverage.get(file);
    if (!fileCoverage) continue;
    const result: FileResult = { file, total: 0, covered: 0, uncoveredLines: [] };
    for (const line of [...lines].sort((a, b) => a - b)) {
      const hits = fileCoverage.get(line);
      if (hits === undefined) continue;
      result.total += 1;
      if (hits > 0) result.covered += 1;
      else result.uncoveredLines.push(line);
    }
    if (result.total > 0) {
      files.push(result);
      total += result.total;
      covered += result.covered;
    }
  }
  const percent = total === 0 ? 100 : (covered / total) * 100;
  return { total, covered, percent, files };
}

/** Compresses sorted line numbers into ranges, e.g. [1,2,3,7] -> "1-3, 7". */
export function formatRanges(lines: readonly number[]): string {
  const parts: string[] = [];
  let start: number | undefined;
  let prev: number | undefined;
  for (const line of lines) {
    if (start !== undefined && prev !== undefined && line === prev + 1) {
      prev = line;
      continue;
    }
    if (start !== undefined && prev !== undefined) {
      parts.push(start === prev ? `${start}` : `${start}-${prev}`);
    }
    start = line;
    prev = line;
  }
  if (start !== undefined && prev !== undefined) {
    parts.push(start === prev ? `${start}` : `${start}-${prev}`);
  }
  return parts.join(', ');
}

export function formatReport(result: DiffCoverageResult, threshold: number): string {
  const passed = result.percent >= threshold;
  const lines = [
    '### Diff coverage',
    '',
    result.total === 0
      ? 'No changed lines with coverage data.'
      : `${result.covered} of ${result.total} changed lines covered (${result.percent.toFixed(1)} %, required ${threshold} %): **${passed ? 'passed' : 'failed'}**`,
  ];
  if (result.files.length > 0) {
    lines.push('', '| File | Covered | Uncovered lines |', '| --- | --- | --- |');
    for (const file of result.files) {
      lines.push(
        `| \`${file.file}\` | ${file.covered}/${file.total} | ${formatRanges(file.uncoveredLines) || '-'} |`,
      );
    }
  }
  return lines.join('\n');
}

export interface RunOptions {
  lcovPath: string;
  /** Directory the lcov `SF:` paths are relative to. */
  coverageRoot: string;
  repoRoot: string;
  threshold: number;
  diffText: string;
}

/** Computes the report and whether the check passed. */
export function runDiffCoverage(options: RunOptions): { passed: boolean; report: string } {
  const mapPath = (sf: string): string =>
    toPosix(relative(options.repoRoot, resolve(options.coverageRoot, sf)));
  const coverage = parseLcov(readFileSync(options.lcovPath, 'utf8'), mapPath);
  const result = computeDiffCoverage(parseUnifiedDiff(options.diffText), coverage);
  return {
    passed: result.percent >= options.threshold,
    report: formatReport(result, options.threshold),
  };
}

function git(args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

export function main(argv: string[]): number {
  const { values } = parseArgs({
    args: argv,
    options: {
      lcov: { type: 'string' },
      root: { type: 'string', default: '.' },
      base: { type: 'string', default: 'origin/main' },
      threshold: { type: 'string', default: '90' },
      'diff-file': { type: 'string' },
    },
  });
  if (!values.lcov) {
    process.stderr.write('Missing --lcov <path to lcov.info>\n');
    return 2;
  }
  const threshold = Number(values.threshold);
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100) {
    process.stderr.write(`Invalid --threshold: ${values.threshold}\n`);
    return 2;
  }
  const repoRoot = git(['rev-parse', '--show-toplevel']).trim();
  const diffText = values['diff-file']
    ? readFileSync(values['diff-file'], 'utf8')
    : git([
        'diff',
        '-U0',
        '--no-color',
        '--no-ext-diff',
        `${values.base}...HEAD`,
        '--',
        values.root,
      ]);
  const { passed, report } = runDiffCoverage({
    lcovPath: resolve(values.lcov),
    coverageRoot: resolve(values.root),
    repoRoot,
    threshold,
    diffText,
  });
  writeSummary(report);
  return passed ? 0 : 1;
}

if (isMainModule(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
