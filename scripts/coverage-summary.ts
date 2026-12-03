/**
 * Writes Vitest's coverage-summary.json as a Markdown table to the CI job summary.
 *
 * Usage: tsx scripts/coverage-summary.ts <coverage-summary.json> [title]
 */
import { readFileSync } from 'node:fs';
import { isMainModule, writeSummary } from './lib/summary.js';

interface Metric {
  total: number;
  covered: number;
  pct: number | 'Unknown';
}

export type CoverageSummary = Record<string, Record<string, Metric>>;

const METRICS = ['lines', 'branches', 'functions', 'statements'] as const;

export function formatCoverageSummary(summary: CoverageSummary, title: string): string {
  const total = summary.total;
  if (!total) throw new Error('coverage-summary.json has no "total" entry');
  const lines = [
    `### ${title}`,
    '',
    '| Metric | Covered | Total | % |',
    '| --- | --- | --- | --- |',
  ];
  for (const name of METRICS) {
    const metric = total[name];
    if (!metric) continue;
    const pct = typeof metric.pct === 'number' ? metric.pct.toFixed(2) : '-';
    lines.push(`| ${name} | ${metric.covered} | ${metric.total} | ${pct} |`);
  }
  return lines.join('\n');
}

export function main(argv: string[]): number {
  const [file, title = 'Coverage'] = argv;
  if (!file) {
    process.stderr.write('Usage: coverage-summary <coverage-summary.json> [title]\n');
    return 2;
  }
  const summary = JSON.parse(readFileSync(file, 'utf8')) as CoverageSummary;
  writeSummary(formatCoverageSummary(summary, title));
  return 0;
}

if (isMainModule(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
