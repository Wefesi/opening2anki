import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeDiffCoverage,
  formatRanges,
  formatReport,
  main,
  parseLcov,
  parseUnifiedDiff,
  runDiffCoverage,
} from './diff-coverage.js';

const LCOV = `TN:
SF:src/math.ts
FN:1,add
DA:1,3
DA:2,3
DA:3,0
DA:4,0
end_of_record
SF:src/other.ts
DA:1,1
end_of_record
`;

// Lines 2-4 of math.ts added; line 3 and 4 are uncovered. A file without coverage data
// (README) and a deleted file are ignored.
const DIFF = `diff --git a/backend/src/math.ts b/backend/src/math.ts
index 1111111..2222222 100644
--- a/backend/src/math.ts
+++ b/backend/src/math.ts
@@ -1,0 +2,3 @@
+const a = 1;
+const b = 2;
+++counter;
diff --git a/backend/README.md b/backend/README.md
--- a/backend/README.md
+++ b/backend/README.md
@@ -1 +1 @@
-old
+new
diff --git a/backend/src/gone.ts b/backend/src/gone.ts
deleted file mode 100644
--- a/backend/src/gone.ts
+++ /dev/null
@@ -1,2 +0,0 @@
-x
-y
`;

const toRepo = (sf: string) => `backend/${sf}`;

describe('parseLcov', () => {
  it('collects hit counts per file and line', () => {
    const coverage = parseLcov(LCOV, toRepo);
    expect([...coverage.keys()]).toEqual(['backend/src/math.ts', 'backend/src/other.ts']);
    expect(coverage.get('backend/src/math.ts')?.get(1)).toBe(3);
    expect(coverage.get('backend/src/math.ts')?.get(3)).toBe(0);
  });

  it('sums repeated records for the same file and ignores DA lines outside a record', () => {
    const coverage = parseLcov('DA:9,9\nSF:a.ts\nDA:1,0\nend_of_record\nSF:a.ts\nDA:1,2\n');
    expect(coverage.get('a.ts')?.get(1)).toBe(2);
    expect(coverage.size).toBe(1);
  });

  it('converts Windows separators', () => {
    const coverage = parseLcov('SF:src\\win.ts\r\nDA:1,1\r\nend_of_record\r\n');
    expect(coverage.has('src/win.ts')).toBe(true);
  });
});

describe('parseUnifiedDiff', () => {
  it('returns added lines with new-file line numbers', () => {
    const changed = parseUnifiedDiff(DIFF);
    expect([...(changed.get('backend/src/math.ts') ?? [])]).toEqual([2, 3, 4]);
    expect([...(changed.get('backend/README.md') ?? [])]).toEqual([1]);
    expect(changed.has('backend/src/gone.ts')).toBe(false);
  });

  it('counts context lines and skips removed lines in hunks with context', () => {
    const diff = `diff --git a/f.ts b/f.ts
--- a/f.ts
+++ b/f.ts
@@ -10,3 +10,3 @@ function f() {
 keep
-old
+new
 keep
\\ No newline at end of file
`;
    expect([...(parseUnifiedDiff(diff).get('f.ts') ?? [])]).toEqual([11]);
  });
});

describe('computeDiffCoverage', () => {
  it('fails an uncovered changed line', () => {
    const result = computeDiffCoverage(parseUnifiedDiff(DIFF), parseLcov(LCOV, toRepo));
    expect(result.total).toBe(3);
    expect(result.covered).toBe(1);
    expect(result.percent).toBeCloseTo(33.3, 1);
    expect(result.files).toEqual([
      { file: 'backend/src/math.ts', total: 3, covered: 1, uncoveredLines: [3, 4] },
    ]);
  });

  it('passes when every changed line is covered', () => {
    const coverage = parseLcov(
      LCOV.replace('DA:3,0', 'DA:3,1').replace('DA:4,0', 'DA:4,5'),
      toRepo,
    );
    const result = computeDiffCoverage(parseUnifiedDiff(DIFF), coverage);
    expect(result.percent).toBe(100);
  });

  it('reports 100 % when no instrumented line changed', () => {
    const result = computeDiffCoverage(new Map([['docs/x.md', new Set([1])]]), new Map());
    expect(result).toEqual({ total: 0, covered: 0, percent: 100, files: [] });
  });

  it('skips changed lines that are not instrumented', () => {
    const coverage = new Map([['a.ts', new Map([[1, 0]])]]);
    const result = computeDiffCoverage(new Map([['a.ts', new Set([5])]]), coverage);
    expect(result.total).toBe(0);
  });
});

describe('formatting', () => {
  it('compresses line ranges', () => {
    expect(formatRanges([1, 2, 3, 7, 9, 10])).toBe('1-3, 7, 9-10');
    expect(formatRanges([])).toBe('');
  });

  it('renders a failing report with uncovered lines', () => {
    const report = formatReport(
      {
        total: 3,
        covered: 1,
        percent: 33.33,
        files: [{ file: 'a.ts', total: 3, covered: 1, uncoveredLines: [3, 4] }],
      },
      90,
    );
    expect(report).toContain('1 of 3 changed lines covered (33.3 %, required 90 %): **failed**');
    expect(report).toContain('| `a.ts` | 1/3 | 3-4 |');
  });

  it('renders the empty case', () => {
    expect(formatReport({ total: 0, covered: 0, percent: 100, files: [] }, 90)).toContain(
      'No changed lines with coverage data.',
    );
  });
});

describe('command line', () => {
  let dir: string;
  let lcovPath: string;
  let diffPath: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'diff-coverage-'));
    lcovPath = join(dir, 'lcov.info');
    diffPath = join(dir, 'changes.diff');
    writeFileSync(diffPath, DIFF);
    vi.stubEnv('GITHUB_STEP_SUMMARY', '');
    vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  });

  it('maps lcov paths relative to the coverage root', () => {
    writeFileSync(lcovPath, LCOV);
    const { passed, report } = runDiffCoverage({
      lcovPath,
      coverageRoot: join(dir, 'backend'),
      repoRoot: dir,
      threshold: 90,
      diffText: DIFF,
    });
    expect(passed).toBe(false);
    expect(report).toContain('`backend/src/math.ts`');
  });

  it('exits 1 for an uncovered changed line and 0 when covered', () => {
    writeFileSync(lcovPath, LCOV);
    expect(main(['--lcov', lcovPath, '--root', 'backend', '--diff-file', diffPath])).toBe(1);

    writeFileSync(lcovPath, LCOV.replace('DA:3,0', 'DA:3,1').replace('DA:4,0', 'DA:4,1'));
    expect(main(['--lcov', lcovPath, '--root', 'backend', '--diff-file', diffPath])).toBe(0);
  });

  it('honours a lower threshold', () => {
    writeFileSync(lcovPath, LCOV);
    const args = ['--lcov', lcovPath, '--root', 'backend', '--diff-file', diffPath];
    expect(main([...args, '--threshold', '30'])).toBe(0);
  });

  it('rejects missing or invalid arguments', () => {
    expect(main([])).toBe(2);
    expect(main(['--lcov', lcovPath, '--threshold', 'abc'])).toBe(2);
  });
});
