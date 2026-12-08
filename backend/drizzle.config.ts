import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'drizzle-kit';

// Paths relative to the working directory, so the config works from the repo root and from
// backend/. drizzle-kit needs them relative (it prefixes the cwd to absolute snapshot paths on
// Windows) and with forward slashes (it globs the schema path).
const here = (path: string) =>
  relative(process.cwd(), fileURLToPath(new URL(path, import.meta.url))).replaceAll('\\', '/');

export default defineConfig({
  dialect: 'sqlite',
  schema: here('./src/db/schema.ts'),
  out: here('./drizzle'),
});
