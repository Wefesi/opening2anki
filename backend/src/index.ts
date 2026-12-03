import packageJson from '../package.json' with { type: 'json' };

/** Version of the opening2anki backend, taken from its package.json. */
export const VERSION: string = packageJson.version;
