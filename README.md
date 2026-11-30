# mcp-kit

[![CI](https://github.com/m-d-b-code/mcp-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/m-d-b-code/mcp-kit/actions/workflows/ci.yml)

The shared foundation of MCP servers that sit **behind a gateway**, as two npm packages released
together under one version:

| Package                                           | What                                                                                        | Install as        |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------- |
| [`@m-d-b-code/mcp-kit`](packages/mcp-kit)         | Runtime: authenticated HTTP transport, config, logging, job-run reporting, gateway protocol | `dependencies`    |
| [`@m-d-b-code/mcp-kit-dev`](packages/mcp-kit-dev) | Tooling: ESLint config, Vitest setup and offline guard, Knip config, base tsconfig          | `devDependencies` |

Split so that a project's production install (`npm ci --omit=dev`) holds the runtime and the MCP
SDK, and nothing of its lint or test tooling. The repository also hosts the reusable CI workflow
(`.github/workflows/mcp-project.yml`), documented in the
[mcp-kit-dev README](packages/mcp-kit-dev#readme).

## Versioning

Semantic versioning. While at `0.x`, a minor release may break; pin accordingly. Releases are
published from CI with npm trusted publishing and provenance: `npm version <level>` at the root
(it versions both packages), then `git push --follow-tags`. See [CHANGELOG.md](CHANGELOG.md).

## Contributing

Issues and pull requests are welcome. `npm install` sets up the workspaces and the git hooks;
`npm run check` runs formatting, then types, lint, Knip, tests and the build of each package, as CI
does. Commit subjects follow [Conventional Commits](https://www.conventionalcommits.org/).

## License

[MIT](LICENSE)
