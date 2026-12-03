import { describe, expect, it } from 'vitest';
import packageJson from '../package.json' with { type: 'json' };
import { VERSION } from '../src/index.js';

describe('backend package', () => {
  it('exports the version from package.json', () => {
    expect(VERSION).toBe(packageJson.version);
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+/);
  });
});
