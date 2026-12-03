/**
 * Licence check: fails when an installed dependency (production or development, direct or
 * transitive, in any workspace) has a licence outside the allowlist in docs/licensing.md.
 *
 * Usage:
 *   tsx scripts/check-licenses.ts [--input license-checker.json] [--overrides file.json]
 *
 * Without `--input`, license-checker-rseidelsohn is run over the repository.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { isMainModule, writeSummary } from './lib/summary.js';

/** SPDX ids allowed for everything shipped or used (docs/licensing.md). */
export const ALLOWED_LICENSES: ReadonlySet<string> = new Set([
  'CC0-1.0',
  'Unlicense',
  '0BSD',
  'MIT',
  'MIT-0',
  'ISC',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'PSF-2.0',
  'Apache-2.0',
  'BlueOak-1.0.0',
  'CC-BY-4.0',
  'OFL-1.1',
]);

/** Allowed only for transitive dependencies or listed test tools, used unmodified. */
export const TRANSITIVE_ONLY_LICENSES: ReadonlySet<string> = new Set(['MPL-2.0']);

/** The project's own packages (private workspaces) are not checked. */
export const OWN_PACKAGE_PREFIX = 'opening2anki';

/** One entry of license-checker's JSON output. */
export interface CheckerEntry {
  licenses?: string | string[];
  path?: string;
}

export type CheckerOutput = Record<string, CheckerEntry>;

export interface Override {
  /** The licence string the checker reports; the override stops applying if it changes. */
  license: string;
  /** Why the package is acceptable. Required. */
  reason: string;
}

export interface Overrides {
  /** Package name -> accepted licence and reason. */
  packages: Record<string, Override>;
  /** Directly declared test tools that may use a transitive-only licence (MPL-2.0). */
  mplTestTools: string[];
}

export interface Violation {
  name: string;
  version: string;
  license: string;
  reason: string;
}

export interface CheckResult {
  checked: number;
  /** Count of packages per reported licence. */
  byLicense: Map<string, number>;
  violations: Violation[];
  overridden: string[];
}

/** Splits "name@version" (scoped names start with "@"). */
export function splitPackageKey(key: string): { name: string; version: string } {
  const at = key.lastIndexOf('@');
  if (at <= 0) return { name: key, version: '' };
  return { name: key.slice(0, at), version: key.slice(at + 1) };
}

type Token = '(' | ')' | 'AND' | 'OR' | 'WITH' | { id: string };

function tokenize(expression: string): Token[] {
  const tokens: Token[] = [];
  for (const part of expression
    .replace(/([()])/g, ' $1 ')
    .trim()
    .split(/\s+/)) {
    if (part === '') continue;
    const upper = part.toUpperCase();
    if (part === '(' || part === ')') tokens.push(part);
    else if (upper === 'AND' || upper === 'OR' || upper === 'WITH') tokens.push(upper);
    else tokens.push({ id: part });
  }
  return tokens;
}

/**
 * Evaluates an SPDX licence expression: `OR` passes if one side is allowed, `AND` needs both.
 * `WITH <exception>` is judged by the licence alone. Returns false for unparseable input.
 */
export function evaluateExpression(
  expression: string,
  isAllowed: (id: string) => boolean,
): boolean {
  const tokens = tokenize(expression);
  let pos = 0;

  const parseOr = (): boolean => {
    let value = parseAnd();
    while (tokens[pos] === 'OR') {
      pos += 1;
      const right = parseAnd();
      value = value || right;
    }
    return value;
  };
  const parseAnd = (): boolean => {
    let value = parseAtom();
    while (tokens[pos] === 'AND') {
      pos += 1;
      const right = parseAtom();
      value = value && right;
    }
    return value;
  };
  const parseAtom = (): boolean => {
    const token = tokens[pos];
    pos += 1;
    if (token === '(') {
      const value = parseOr();
      if (tokens[pos] !== ')') throw new Error('missing )');
      pos += 1;
      return value;
    }
    if (token === undefined || typeof token === 'string') throw new Error('unexpected token');
    if (tokens[pos] === 'WITH') {
      const exception = tokens[pos + 1];
      if (exception === undefined || typeof exception === 'string') throw new Error('bad WITH');
      pos += 2;
    }
    return isAllowed(token.id.replace(/\+$/, ''));
  };

  try {
    if (tokens.length === 0) return false;
    const value = parseOr();
    return pos === tokens.length && value;
  } catch {
    return false;
  }
}

/** Formats the checker's licence field as one expression (arrays mean dual licensing). */
export function licenseExpression(licenses: string | string[] | undefined): string {
  if (licenses === undefined) return 'UNKNOWN';
  if (Array.isArray(licenses)) {
    return licenses.length === 0 ? 'UNKNOWN' : licenses.map((l) => `(${l})`).join(' OR ');
  }
  return licenses;
}

export function checkLicenses(
  output: CheckerOutput,
  directDependencies: ReadonlySet<string>,
  overrides: Overrides,
): CheckResult {
  const byLicense = new Map<string, number>();
  const violations: Violation[] = [];
  const overridden: string[] = [];
  let checked = 0;

  for (const [key, entry] of Object.entries(output).sort(([a], [b]) => a.localeCompare(b))) {
    const { name, version } = splitPackageKey(key);
    if (name.startsWith(OWN_PACKAGE_PREFIX)) continue;
    checked += 1;
    const license = licenseExpression(entry.licenses);
    byLicense.set(license, (byLicense.get(license) ?? 0) + 1);

    const override = overrides.packages[name];
    if (override && override.license === license) {
      overridden.push(`${key} (${license}): ${override.reason}`);
      continue;
    }

    const isDirect = directDependencies.has(name);
    const mayUseTransitiveOnly = !isDirect || overrides.mplTestTools.includes(name);
    const isAllowed = (id: string) =>
      ALLOWED_LICENSES.has(id) || (TRANSITIVE_ONLY_LICENSES.has(id) && mayUseTransitiveOnly);
    if (evaluateExpression(license, isAllowed)) continue;

    const usesTransitiveOnly = [...TRANSITIVE_ONLY_LICENSES].some((id) => license.includes(id));
    violations.push({
      name,
      version,
      license,
      reason:
        usesTransitiveOnly && isDirect
          ? 'allowed only for transitive dependencies or listed test tools'
          : 'not on the licence allowlist',
    });
  }
  return { checked, byLicense, violations, overridden };
}

export function formatReport(result: CheckResult): string {
  const lines = [
    '### Licence check',
    '',
    result.violations.length === 0
      ? `${result.checked} packages checked: **passed**`
      : `${result.checked} packages checked, ${result.violations.length} not allowed: **failed**`,
  ];
  if (result.violations.length > 0) {
    lines.push('', '| Package | Version | Licence | Problem |', '| --- | --- | --- | --- |');
    for (const v of result.violations) {
      lines.push(`| \`${v.name}\` | ${v.version} | ${v.license} | ${v.reason} |`);
    }
  }
  lines.push('', '| Licence | Packages |', '| --- | --- |');
  for (const [license, count] of [...result.byLicense].sort((a, b) => b[1] - a[1])) {
    lines.push(`| ${license} | ${count} |`);
  }
  if (result.overridden.length > 0) {
    lines.push('', 'Overrides (`scripts/license-overrides.json`):', '');
    for (const entry of result.overridden) lines.push(`- ${entry}`);
  }
  return lines.join('\n');
}

/** Names of all dependencies declared in the root and workspace package.json files. */
export function readDirectDependencies(repoRoot: string): Set<string> {
  const names = new Set<string>();
  const rootManifest = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8')) as {
    workspaces?: string[];
  };
  const manifests = [join(repoRoot, 'package.json')];
  for (const workspace of rootManifest.workspaces ?? []) {
    const manifest = join(repoRoot, workspace, 'package.json');
    if (existsSync(manifest)) manifests.push(manifest);
  }
  for (const manifest of manifests) {
    const pkg = JSON.parse(readFileSync(manifest, 'utf8')) as Record<string, unknown>;
    for (const field of [
      'dependencies',
      'devDependencies',
      'optionalDependencies',
      'peerDependencies',
    ]) {
      const deps = pkg[field];
      if (deps && typeof deps === 'object') {
        for (const name of Object.keys(deps)) names.add(name);
      }
    }
  }
  return names;
}

export function parseOverrides(text: string): Overrides {
  const raw = JSON.parse(text) as Partial<Overrides> & Record<string, unknown>;
  const packages = raw.packages ?? {};
  for (const [name, entry] of Object.entries(packages)) {
    if (!entry?.license || !entry.reason?.trim()) {
      throw new Error(`Override for ${name} needs "license" and a non-empty "reason"`);
    }
  }
  return { packages, mplTestTools: raw.mplTestTools ?? [] };
}

function runChecker(repoRoot: string): CheckerOutput {
  const require = createRequire(import.meta.url);
  const bin = join(
    dirname(require.resolve('license-checker-rseidelsohn/package.json')),
    'bin',
    'license-checker-rseidelsohn.js',
  );
  const json = execFileSync(process.execPath, [bin, '--json', '--unknown', '--start', repoRoot], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  return JSON.parse(json) as CheckerOutput;
}

export function main(argv: string[]): number {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const { values } = parseArgs({
    args: argv,
    options: {
      input: { type: 'string' },
      overrides: { type: 'string', default: join(repoRoot, 'scripts', 'license-overrides.json') },
    },
  });
  const overrides = parseOverrides(readFileSync(values.overrides, 'utf8'));
  const output: CheckerOutput = values.input
    ? (JSON.parse(readFileSync(values.input, 'utf8')) as CheckerOutput)
    : runChecker(repoRoot);
  const result = checkLicenses(output, readDirectDependencies(repoRoot), overrides);
  writeSummary(formatReport(result));
  for (const v of result.violations) {
    process.stderr.write(`Not allowed: ${v.name}@${v.version} (${v.license}): ${v.reason}\n`);
  }
  return result.violations.length === 0 ? 0 : 1;
}

if (isMainModule(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
