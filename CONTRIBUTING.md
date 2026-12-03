# Contributing

Thanks for your interest in opening2anki. Bug reports, ideas and pull requests are welcome.

## Licence of contributions

opening2anki is open source under the [MIT License](LICENSE). By submitting a contribution (code, documentation, data, images or any other material), you confirm that:

1. You wrote the contribution yourself, or you have the right to submit it under these terms.
2. You license your contribution under the MIT License, like the rest of the project.
3. Your contribution contains no third-party material whose licence is not allowed by the [licence policy](docs/licensing.md).

You keep the copyright in your contribution.

## How to contribute

1. Open an issue first for larger changes, so the approach can be agreed on.
2. Read [CLAUDE.md](CLAUDE.md) for the workflow, conventions and hard rules. Planned and implemented behaviour lives in `openspec/`.
3. Before you push, run:

   ```bash
   npm ci
   npx biome check .
   npm run typecheck
   npm test
   npm run licenses
   ```

4. Use a [Conventional Commits](https://www.conventionalcommits.org/) title for the pull request (`feat:`, `fix:`, `docs:`, ...).
