# mcp-kit

Two public npm packages, released together under one version from this npm workspace:

- `packages/mcp-kit` → `@m-d-b-code/mcp-kit`: the runtime of MCP servers reached through a gateway
  (authenticated HTTP transport, config, logging, job-run reporting, gateway protocol).
- `packages/mcp-kit-dev` → `@m-d-b-code/mcp-kit-dev`: their ESLint config, test setup, Knip config
  and base tsconfig, installed as a dev dependency.

The root also holds the reusable CI workflow (`.github/workflows/mcp-project.yml`). `CLAUDE.md`
only imports this file.

## Rules

- **Public repository**: nothing specific to one deployment (host names, internal URLs, secrets).
  Everything comes from the project's environment.
- **Every release reaches every dependent**, possibly unattended. A breaking change is a major
  release (a minor while at `0.x`), never a patch. Record it in `CHANGELOG.md`.
- **The runtime package ships to production**: projects install it with `--omit=dev`, so whatever
  it depends on, peers included, lands in their images. It peers on the MCP SDK and nothing else
  (`tests/manifest.test.ts`); tooling goes to `mcp-kit-dev`. Add a runtime dependency only as a
  last resort.
- `src/protocol.ts` depends on nothing: gateways import it without the server SDK.

## Work and validation

- `npm run check` at the root (Prettier, then each package's types, ESLint, Knip, tests, build)
  runs in `pre-push` and in CI. `mcp-kit-dev` comes first in `workspaces`: `mcp-kit` is checked
  through its built exports, the way a project uses them.
- `mcp-kit` depends on `mcp-kit-dev` as `"*"`, so it always links the workspace copy whatever
  the version.
- Commit subjects follow Conventional Commits (`commit-msg` hook).
- Release: `npm version <level>` at the root (its `version` script versions both packages), then
  `git push --follow-tags` (`publish.yml` publishes each package not on npm yet).

## Style

English everywhere: code, comments, docs, error and log messages. Comments explain a non-obvious
_why_, not the _what_.
