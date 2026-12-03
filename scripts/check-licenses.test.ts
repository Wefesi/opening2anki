import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkLicenses,
  evaluateExpression,
  formatReport,
  licenseExpression,
  main,
  type Overrides,
  parseOverrides,
  readDirectDependencies,
  splitPackageKey,
} from './check-licenses.js';

const NO_OVERRIDES: Overrides = { packages: {}, mplTestTools: [] };
const allowMit = (id: string) => id === 'MIT' || id === 'ISC';

describe('evaluateExpression', () => {
  it.each([
    ['MIT', true],
    ['GPL-3.0', false],
    ['MIT OR GPL-3.0', true],
    ['(GPL-3.0 OR MIT)', true],
    ['MIT AND GPL-3.0', false],
    ['MIT AND ISC', true],
    ['(MIT AND ISC) OR GPL-3.0', true],
    ['GPL-3.0 OR (MIT AND LGPL-2.1)', false],
    ['MIT+', true],
    ['GPL-2.0 WITH Classpath-exception-2.0', false],
    ['MIT WITH Some-exception', true],
    ['mit or isc', false],
    ['', false],
    ['(MIT', false],
    ['MIT OR', false],
    ['MIT ISC', false],
    ['MIT WITH', false],
  ])('%s -> %s', (expression, expected) => {
    expect(evaluateExpression(expression, allowMit)).toBe(expected);
  });
});

describe('helpers', () => {
  it('splits package keys including scoped names', () => {
    expect(splitPackageKey('react@18.3.1')).toEqual({ name: 'react', version: '18.3.1' });
    expect(splitPackageKey('@biomejs/biome@2.6.10')).toEqual({
      name: '@biomejs/biome',
      version: '2.6.10',
    });
    expect(splitPackageKey('noversion')).toEqual({ name: 'noversion', version: '' });
  });

  it('turns licence arrays into OR expressions', () => {
    expect(licenseExpression(['MIT', 'Apache-2.0'])).toBe('(MIT) OR (Apache-2.0)');
    expect(licenseExpression([])).toBe('UNKNOWN');
    expect(licenseExpression(undefined)).toBe('UNKNOWN');
  });

  it('validates overrides', () => {
    expect(parseOverrides('{}')).toEqual(NO_OVERRIDES);
    expect(() => parseOverrides('{"packages":{"x":{"license":"Foo","reason":" "}}}')).toThrow(
      /needs "license" and a non-empty "reason"/,
    );
  });

  it('reads direct dependencies of the root and workspaces', () => {
    const repoRoot = fileURLToPath(new URL('..', import.meta.url));
    const direct = readDirectDependencies(repoRoot);
    expect(direct.has('@biomejs/biome')).toBe(true);
    expect(direct.has('@vitest/coverage-v8')).toBe(true);
    expect(direct.has('react')).toBe(true);
  });
});

describe('checkLicenses', () => {
  it('fails a GPL-3.0 package and names it with its licence', () => {
    const result = checkLicenses(
      { 'gpl-lib@1.0.0': { licenses: 'GPL-3.0' }, 'ok@1.0.0': { licenses: 'MIT' } },
      new Set(),
      NO_OVERRIDES,
    );
    expect(result.violations).toEqual([
      {
        name: 'gpl-lib',
        version: '1.0.0',
        license: 'GPL-3.0',
        reason: 'not on the licence allowlist',
      },
    ]);
    expect(result.checked).toBe(2);
  });

  it('passes allowlisted licences and skips the own packages', () => {
    const result = checkLicenses(
      {
        'a@1.0.0': { licenses: 'Apache-2.0' },
        'b@1.0.0': { licenses: 'MIT OR GPL-3.0' },
        'c@1.0.0': { licenses: ['BSD-3-Clause'] },
        'opening2anki@0.1.0': { licenses: 'UNLICENSED' },
        'opening2anki-frontend@0.1.0': { licenses: 'UNLICENSED' },
      },
      new Set(),
      NO_OVERRIDES,
    );
    expect(result.violations).toEqual([]);
    expect(result.checked).toBe(3);
  });

  it('fails unknown licences', () => {
    const result = checkLicenses({ 'x@1.0.0': {} }, new Set(), NO_OVERRIDES);
    expect(result.violations[0]?.license).toBe('UNKNOWN');
  });

  it('allows MPL-2.0 only for transitive dependencies and listed test tools', () => {
    const output = { 'mpl-lib@2.0.0': { licenses: 'MPL-2.0' } };
    expect(checkLicenses(output, new Set(), NO_OVERRIDES).violations).toEqual([]);

    const direct = checkLicenses(output, new Set(['mpl-lib']), NO_OVERRIDES);
    expect(direct.violations[0]?.reason).toBe(
      'allowed only for transitive dependencies or listed test tools',
    );

    const testTool = checkLicenses(output, new Set(['mpl-lib']), {
      packages: {},
      mplTestTools: ['mpl-lib'],
    });
    expect(testTool.violations).toEqual([]);
  });

  it('applies an override only while the reported licence matches', () => {
    const overrides: Overrides = {
      packages: { data: { license: 'CC-BY-3.0', reason: 'data only' } },
      mplTestTools: [],
    };
    const ok = checkLicenses({ 'data@1.0.0': { licenses: 'CC-BY-3.0' } }, new Set(), overrides);
    expect(ok.violations).toEqual([]);
    expect(ok.overridden).toEqual(['data@1.0.0 (CC-BY-3.0): data only']);

    const changed = checkLicenses({ 'data@2.0.0': { licenses: 'GPL-3.0' } }, new Set(), overrides);
    expect(changed.violations).toHaveLength(1);
  });

  it('renders the report', () => {
    const result = checkLicenses(
      { 'gpl-lib@1.0.0': { licenses: 'GPL-3.0' }, 'ok@1.0.0': { licenses: 'MIT' } },
      new Set(),
      { packages: { ok: { license: 'MIT', reason: 'example' } }, mplTestTools: [] },
    );
    const report = formatReport(result);
    expect(report).toContain('2 packages checked, 1 not allowed: **failed**');
    expect(report).toContain('| `gpl-lib` | 1.0.0 | GPL-3.0 | not on the licence allowlist |');
    expect(report).toContain('| MIT | 1 |');
    expect(report).toContain('- ok@1.0.0 (MIT): example');
  });
});

describe('command line', () => {
  let stderr: string[];

  beforeEach(() => {
    stderr = [];
    vi.stubEnv('GITHUB_STEP_SUMMARY', '');
    vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    vi.spyOn(process.stderr, 'write').mockImplementation((chunk) => {
      stderr.push(String(chunk));
      return true;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('fails for the GPL-3.0 fixture and names the package and licence', () => {
    const fixture = fileURLToPath(new URL('./fixtures/licenses-gpl.json', import.meta.url));
    expect(main(['--input', fixture])).toBe(1);
    expect(stderr.join('')).toContain('chess-gpl-lib@3.0.0 (GPL-3.0)');
  });

  it('passes for allowlisted licences', () => {
    const fixture = fileURLToPath(new URL('./fixtures/licenses-allowed.json', import.meta.url));
    expect(main(['--input', fixture])).toBe(0);
  });
});
