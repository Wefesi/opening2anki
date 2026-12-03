import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Prints Markdown and, when running in GitHub Actions, appends it to the job summary.
 */
export function writeSummary(markdown: string, env: NodeJS.ProcessEnv = process.env): void {
  const summaryFile = env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    appendFileSync(summaryFile, `${markdown}\n`, 'utf8');
  }
  process.stdout.write(`${markdown}\n`);
}

/** True when the module at `metaUrl` is the script Node was started with. */
export function isMainModule(metaUrl: string, argv: readonly string[] = process.argv): boolean {
  const entry = argv[1];
  if (!entry) return false;
  const self = fileURLToPath(metaUrl);
  const started = resolve(entry);
  return process.platform === 'win32'
    ? self.toLowerCase() === started.toLowerCase()
    : self === started;
}
