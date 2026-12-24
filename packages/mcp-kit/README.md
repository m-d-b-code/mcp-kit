# @m-d-b-code/mcp-kit

[![CI](https://github.com/m-d-b-code/mcp-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/m-d-b-code/mcp-kit/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@m-d-b-code/mcp-kit)](https://www.npmjs.com/package/@m-d-b-code/mcp-kit)

The shared runtime of MCP servers that sit **behind a gateway**: servers nobody calls directly,
reached only by an aggregator that discovers their tools and exposes them to its own clients, over
an internal network. Everything each such server used to copy lives here:

- **HTTP transport**: `/mcp` behind a shared secret (`x-mcp-token` header, constant-time
  comparison), `/health` without one for the container healthcheck, a bounded request body (64 KiB
  by default), clean shutdown on `SIGTERM`. Stateless, JSON responses, one `McpServer` per request.
- **Protocol revisions**: whatever the installed SDK speaks (`2026-07-28` today), with 2025-era
  clients still served statelessly unless `legacy: "reject"` makes the server modern-only.
- **Configuration** read from the environment: a clear error at startup, never a degraded mode.
- **Logging** to stderr, its level set by a variable of the project's choosing.
- **Job-run reporting**: a server's internal timer reports each run to the gateway, which can then
  notice a timer that stopped.

It is deliberately opinionated: one transport shape, one auth scheme. If your server faces clients
directly (OAuth, sessions, SSE streams), use the MCP SDK on its own.

The lint, test and dead-code setup these projects share is a separate package,
[`@m-d-b-code/mcp-kit-dev`](https://www.npmjs.com/package/@m-d-b-code/mcp-kit-dev), installed as a
dev dependency: nothing of it reaches a production install.

## Install

```sh
npm install @m-d-b-code/mcp-kit @modelcontextprotocol/server @modelcontextprotocol/node
```

The MCP SDK is a peer dependency, and the only one: one copy, at the version the project picks.
Node.js 26 or later.

## Server

```ts
import { McpServer } from "@modelcontextprotocol/server";
import {
  createBridgeServer,
  isEntryPoint,
  listen,
  loggerFactory,
  readListenConfig,
  runMain,
} from "@m-d-b-code/mcp-kit";

const log = loggerFactory("DEMO_LOG_LEVEL")("http");

function buildServer(): McpServer {
  const server = new McpServer({ name: "demo", version: "1.0.0" });
  // server.registerTool(…)
  return server;
}

async function main(): Promise<void> {
  // DEMO_MCP_TOKEN (required, 32 characters or more), DEMO_MCP_PORT, DEMO_MCP_HOST
  const config = readListenConfig(process.env, "DEMO", 8788);
  const server = createBridgeServer({ token: config.token, buildServer, log });
  await listen(server, config);
  log.info(`listening on ${config.host}:${config.port}`);
}

if (isEntryPoint(import.meta.url)) await runMain(main, log);
```

A `ConfigError` thrown by `main` becomes one log line and exit code 2. `readToken`,
`readInteger` and `readOptional` read the project's own variables. `listen` takes an
`onShutdown` callback to close stores and timers. `createBridgeServer` takes `maxBodyBytes` for
tools that receive whole documents as arguments, `legacy: "reject"` to refuse 2025-era clients
when the gateway only speaks `PROTOCOL_VERSION`, and `routes` for extra JSON paths behind the
same token (an operator's status page, say):

```ts
createBridgeServer({ token, buildServer, routes: { "/status": () => store.status() } });
```

## Gateway side

`@m-d-b-code/mcp-kit/protocol` has no dependency at all, not even the SDK. A gateway imports the
same header name as its servers, so the two ends cannot drift:

```ts
import { TOKEN_HEADER } from "@m-d-b-code/mcp-kit/protocol";

const transport = new StreamableHTTPClientTransport(url, {
  requestInit: { headers: { [TOKEN_HEADER]: secret } },
});
// "auto": the newest revision both sides speak, 2025 for a server that knows nothing newer.
// `{ pin: PROTOCOL_VERSION }` instead, against servers started with `legacy: "reject"`.
const client = new Client(info, { versionNegotiation: { mode: "auto" } });
```

## Job-run reporting

```ts
import { jobReporter } from "@m-d-b-code/mcp-kit";

const report = jobReporter(); // JOBS_REPORT_URL + JOBS_REPORT_TOKEN, or nothing is sent
report("sync", { ok: true, detail: "12 rows", startedAt });
```

Each run is sent as `POST <JOBS_REPORT_URL>/<job>` with the token in `x-mcp-token` and a
`JobRun` body (`{ ok, detail, startedAt }`). A failed report is only logged. The receiver
validates the body with `parseJobRun` from `/protocol`.

## Versioning

Semantic versioning, released together with its sibling package under one version. While at
`0.x`, a minor release may break; pin accordingly. See
[CHANGELOG.md](https://github.com/m-d-b-code/mcp-kit/blob/main/CHANGELOG.md).

## License

[MIT](LICENSE)

## Optional local search

When the gateway reserves `homelab_search_v1` for private discovery, opt in inside your server
factory using the separate search entry point. Skip registration if you have no local records.

```ts
import { registerSearch } from "@m-d-b-code/mcp-kit/search";

registerSearch(server, (query, take) =>
  store.find(query, take).map(({ id, title, summary }) => ({
    id,
    title,
    snippet: summary,
    open: { tool: "detail", args: { id } },
  })),
);
```

The callback receives a trimmed query and **take = requested limit + 1** (at most 21).
Return up to that many distinct, ranked hits, synchronously or asynchronously. The kit trims the
extra hit and sets `more`. Return an empty array for no matches and throw on failure.
Choose stable identifiers and safe excerpts. Omit optional ISO dates and local read-only links
when unavailable. Keep queries and excerpts out of logs. Never sync or fetch remote data here.

## Optional notifications

When the gateway sends notifications for its projects, declare the topics and what there is to say.
Skip registration if the server has nothing to announce.

```ts
import { registerNotices } from "@m-d-b-code/mcp-kit/notices";

registerNotices(server, [{ id: "arrival", title: "Parcel arrived" }], () =>
  store.arrivedSince(yesterday()).map((parcel) => ({
    id: `arrival-${parcel.id}`,
    topic: "arrival",
    title: `${parcel.sender}: ready to collect`,
    lines: [parcel.shop, `Until ${parcel.deadline}`],
    at: parcel.arrivedAt,
    until: parcel.deadlineAt,
  })),
);
```

The callback returns the **current** notices, not only the new ones: the gateway polls it every few
minutes, announces each `id` once and handles devices, choices and retries. So an `id` is stable
and never reused, and a notice stays listed for a few hours. Read local data only, since a poll must
change nothing. Put the news in the title and one fact per line; long texts are cut. Never put a
secret in a notice: it shows on a lock screen.
