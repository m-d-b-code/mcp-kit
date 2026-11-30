# @m-d-b-code/mcp-kit-dev

[![CI](https://github.com/m-d-b-code/mcp-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/m-d-b-code/mcp-kit/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@m-d-b-code/mcp-kit-dev)](https://www.npmjs.com/package/@m-d-b-code/mcp-kit-dev)

The development setup shared by MCP server projects built on
[`@m-d-b-code/mcp-kit`](https://www.npmjs.com/package/@m-d-b-code/mcp-kit): ESLint config, Vitest
setup with an offline guard, Knip config, base tsconfig, and the reusable CI workflow of the
[mcp-kit repository](https://github.com/m-d-b-code/mcp-kit).

A dev dependency, so that `npm ci --omit=dev` leaves all of it, and the tools it configures, out of
the project's image:

```sh
npm install --save-dev @m-d-b-code/mcp-kit-dev eslint @eslint/js typescript-eslint \
  eslint-plugin-regexp @vitest/eslint-plugin vitest knip
```

Those tools are peer dependencies: the project picks their versions, and npm checks they fit.

## Usage

`tsconfig.json` (compiles `src/` to `dist/`, paths resolved from the project):

```json
{ "extends": "@m-d-b-code/mcp-kit-dev/tsconfig.json" }
```

`eslint.config.js`:

```js
import { mcpProjectConfig } from "@m-d-b-code/mcp-kit-dev/eslint";

export default mcpProjectConfig({ root: import.meta.dirname });
```

Typed `strict` and `stylistic` rules, `regexp`, `vitest` on `tests/`, exhaustive `switch`, no
nullish value interpolated into text, no write to `process.stdout` from `src/` (it carries the
protocol on stdio), and caps on the size of the sources (complexity 20, depth 4, 80 lines per
function, 300 per file): `limits: { … }` changes some of them, `limits: false` drops them. Spread
the result and add the project's own blocks after it.

`vitest.config.ts` (add `@vitest/coverage-v8` for coverage):

```ts
import { mcpVitestConfig } from "@m-d-b-code/mcp-kit-dev/vitest";

export default mcpVitestConfig({
  thresholds: { statements: 90, branches: 80, functions: 90, lines: 90 },
  unsetEnv: ["DEMO_API_KEY"],
});
```

Tests run offline: `fetch` refuses any host but the loopback, so a test that forgot its fake
upstream fails instead of calling the real service. `unsetEnv` removes the developer's
credentials before each test file. `vitest run --coverage` checks the floor (report in
`coverage/`). Extra settings go through `mergeConfig`; without the factory, the guard alone is
`setupFiles: ["@m-d-b-code/mcp-kit-dev/offline"]`.

`knip.config.ts`, to find unused files, exports and dependencies:

```ts
import { mcpKnipConfig } from "@m-d-b-code/mcp-kit-dev/knip";

export default mcpKnipConfig();
```

Sources in `src/` and `tests/`, entries found by knip itself (`package.json` scripts such as
`serve`, configs, tests), types exported next to the function that takes them left alone.
`entry`, `ignore` and `ignoreDependencies` add the project's own. Add `knip` to `npm run check`.

`.github/workflows/ci.yml` (runs `npm ci` then `npm run check`):

```yaml
jobs:
  check:
    uses: m-d-b-code/mcp-kit/.github/workflows/mcp-project.yml@<sha> # vX.Y.Z
    permissions:
      contents: read
```

The job runs with the permissions the caller grants it. Optional inputs: `node-version`, and
`commit-status` to also report the result as a commit status, which needs `statuses: write`
next to `contents: read`.

## Versioning

Semantic versioning, released together with its sibling package under one version. While at
`0.x`, a minor release may break; pin accordingly. See
[CHANGELOG.md](https://github.com/m-d-b-code/mcp-kit/blob/main/CHANGELOG.md).

## License

[MIT](LICENSE)
