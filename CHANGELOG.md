# Changelog

## 0.6.0

- Add optional notifications through `@m-d-b-code/mcp-kit/notices`: a server declares its topics and
  its current notices, the gateway sends them. Nothing changes for a project that does not use it.

## 0.5.1

- Add optional local gateway search through `@m-d-b-code/mcp-kit/search`.

## 0.5.0

Breaking: the tooling leaves `@m-d-b-code/mcp-kit` for a new package, `@m-d-b-code/mcp-kit-dev`.

The kit declared ESLint, Vitest and Knip as optional peer dependencies. In a project that has them
as dev dependencies, npm marks them `devOptional` and keeps them in `npm ci --omit=dev`: every
project's production image carried its lint and test tooling. `@m-d-b-code/mcp-kit` now peers on
the MCP SDK alone; the tooling is in `@m-d-b-code/mcp-kit-dev`, a dev dependency, so none of it
reaches production.

- `@m-d-b-code/mcp-kit`: `.` and `/protocol`, unchanged.
- `@m-d-b-code/mcp-kit-dev`: `/eslint`, `/vitest`, `/offline`, `/knip` and `/tsconfig.json`,
  unchanged apart from their name. ESLint, `@eslint/js`, `typescript-eslint`,
  `eslint-plugin-regexp`, `@vitest/eslint-plugin`, Vitest and Knip are now required peers.

Migrating a project:

1. `npm install --save-dev @m-d-b-code/mcp-kit-dev`, and `@m-d-b-code/mcp-kit@^0.5.0`.
2. Replace `@m-d-b-code/mcp-kit/` with `@m-d-b-code/mcp-kit-dev/` in `tsconfig.json`,
   `eslint.config.js`, `vitest.config.ts` and `knip.config.ts`.

## 0.4.1

- `mcp-project.yml` no longer caps the job's permissions at `contents: read`: `commit-status`
  failed with a 403, since the `statuses: write` granted by the caller never reached the job. The
  caller's `permissions` now apply as written.

## 0.4.0

Breaking for lint: a project that did not pass `limits` gets new findings to fix.

- `limits` is on by default in `/eslint` (complexity 20, depth 4, 80 lines per function, 300 per
  file). `limits: false` turns the caps off.
- `/knip`: `mcpKnipConfig` for `knip.config.ts` (sources in `src/` and `tests/`, types
  exported next to their function ignored, `entry` / `ignore` / `ignoreDependencies`). `knip`
  becomes an (optional) peer dependency. The kit runs it on itself in `npm run check`.

## 0.3.3

- Built without source maps: the published files no longer point to maps the package does not
  ship (Vite warned on loading `/offline`).

## 0.3.2

- `vitest/valid-expect` accepts `expect(value, message)`, which vitest supports.

## 0.3.1

- `prefer-nullish-coalescing` leaves optional booleans alone: `flag || other` is logic, not a
  default value.

## 0.3.0

Breaking for lint: projects get new findings to fix.

- `/eslint` is stricter: `stylisticTypeChecked`, `eslint-plugin-regexp`, `@vitest/eslint-plugin` on
  tests, `switch-exhaustiveness-check`, `consistent-type-imports`, `prefer-nullish-coalescing`
  (strings excepted), `restrict-template-expressions` with numbers only, `curly`,
  `no-param-reassign`, `no-else-return`, `object-shorthand`, `prefer-template`,
  `array-callback-return`, `radix`, and no `process.stdout` in `src/`. `eslint-plugin-regexp`
  and `@vitest/eslint-plugin` become (optional) peer dependencies.
- `limits` option: opt-in caps on complexity, depth, function and file length.
- `/vitest`: `mcpVitestConfig` (tests in `tests/`, offline guard, v8 coverage of `src/`,
  `thresholds`, `coverageExclude`, `unsetEnv`).
- `/offline`: the setup file that refuses any `fetch` outside the loopback.

## 0.2.1

- `listen` waits for an asynchronous `onShutdown` before exiting, instead of exiting while it
  runs (exit code 1 if it rejects).

## 0.2.0

- `createBridgeServer` takes `routes`: extra paths behind the same token as `/mcp`, answered
  as JSON with what their handler returns (a throw gives a 500 and a log line).
- CI reports the `ci` commit status on Renovate branches.

## 0.1.1

First release published from CI through npm trusted publishing, with provenance. No code
change.

## 0.1.0

First release: `createBridgeServer` (2025-era clients served unless `legacy: "reject"`), `listen`, `runMain`, `isEntryPoint`, configuration readers,
`loggerFactory`, `jobReporter`, errors, the dependency-free `/protocol` entry, the `/eslint`
config, the base tsconfig and the reusable CI workflow.
