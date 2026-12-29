# Contributing to a11y-palette-fixer

Thanks for your interest! This is a small, zero-dependency project, and contributions that keep it that way are very welcome.

## Ground rules

- **Zero dependencies.** The library and tests must run with plain Node 18+ (`node --test`). Please don't add runtime or dev dependencies.
- **ESM only.** The package uses `"type": "module"`.
- **Tests first.** Every behavior change needs a test in `test/` using the built-in `node:test` runner. Contrast values in tests should come from known references (e.g. black/white = 21:1, `#777777` on white ≈ 4.48:1), not from the implementation itself.
- **Honest results.** If a fix target is impossible, the API must say so (`achievable: false`) rather than returning a color that silently fails.

## Getting started

```sh
git clone https://github.com/Islammohamedashraf/a11y-palette-fixer.git
cd a11y-palette-fixer
npm test
node examples/demo.mjs
```

No install step is needed — there is nothing to install.

## Pull requests

1. Fork the repo and create a branch from `main`.
2. Make your change, add or update tests, and make sure `npm test` passes.
3. Update `README.md` if you change the public API or CLI.
4. Open a pull request describing what changed and why. Small, focused PRs are reviewed fastest.

## Reporting issues

Please include the colors involved, the target ratio, what you expected, and what you got. A minimal reproduction (a few lines calling the API or the CLI) helps a lot.

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
