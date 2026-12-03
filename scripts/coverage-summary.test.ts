import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type CoverageSummary, formatCoverageSummary, main } from './coverage-summary.js';

const SUMMARY: CoverageSummary = {
  total: {
    lines: { total: 200, covered: 180, pct: 90 },
    branches: { total: 40, covered: 35, pct: 87.5 },
    functions: { total: 0, covered: 0, pct: 'Unknown' },
    statements: { total: 210, covered: 189, pct: 90 },
  },
};

describe('formatCoverageSummary', () => {
  it('renders the totals as a table', () => {
    const table = formatCoverageSummary(SUMMARY, 'Backend coverage');
    expect(table).toContain('### Backend coverage');
    expect(table).toContain('| lines | 180 | 200 | 90.00 |');
    expect(table).toContain('| branches | 35 | 40 | 87.50 |');
    expect(table).toContain('| functions | 0 | 0 | - |');
  });

  it('rejects a summary without totals', () => {
    expect(() => formatCoverageSummary({}, 'x')).toThrow(/no "total"/);
  });
});

describe('command line', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'coverage-summary-'));
    vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  });

  it('appends the table to the GitHub job summary', () => {
    const input = join(dir, 'coverage-summary.json');
    const summaryFile = join(dir, 'summary.md');
    writeFileSync(input, JSON.stringify(SUMMARY));
    writeFileSync(summaryFile, '');
    vi.stubEnv('GITHUB_STEP_SUMMARY', summaryFile);

    expect(main([input, 'Backend coverage'])).toBe(0);
    expect(readFileSync(summaryFile, 'utf8')).toContain('### Backend coverage');
  });

  it('requires an input file', () => {
    expect(main([])).toBe(2);
  });
});
