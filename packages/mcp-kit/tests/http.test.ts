import { registerSearch } from "../src/search.js";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";

import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { McpServer } from "@modelcontextprotocol/server";

import {
  createBridgeServer,
  MCP_PATH,
  PROTOCOL_VERSION,
  sameSecret,
  TOKEN_HEADER,
} from "../src/index.js";

const TOKEN = "x".repeat(32);
const silent = { debug() {}, info() {}, warn() {}, error() {} };

const opened: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const close of opened.splice(0)) await close();
});

function buildServer(): McpServer {
  const server = new McpServer({ name: "kit-test", version: "1.0.0" });
  server.registerTool(
    "ping",
    { description: "Answers pong.", annotations: { readOnlyHint: true } },
    () => ({ content: [{ type: "text", text: "pong" }] }),
  );
  return server;
}

async function listening(
  options: Partial<Parameters<typeof createBridgeServer>[0]> = {},
): Promise<string> {
  const server = createBridgeServer({ token: TOKEN, buildServer, log: silent, ...options });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  opened.push(() => new Promise((done) => server.close(() => done())));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

async function connected(base: string): Promise<Client> {
  const client = new Client(
    { name: "tests", version: "1.0.0" },
    { versionNegotiation: { mode: { pin: PROTOCOL_VERSION } } },
  );
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`${base}${MCP_PATH}`), {
      requestInit: { headers: { [TOKEN_HEADER]: TOKEN } },
    }),
  );
  opened.push(() => client.close());
  return client;
}

const post = (base: string, body: string, token = TOKEN) =>
  fetch(`${base}${MCP_PATH}`, {
    method: "POST",
    headers: {
      [TOKEN_HEADER]: token,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body,
  });

describe("sameSecret", () => {
  it("never accepts an empty secret, and compares whatever the length", () => {
    expect(sameSecret("", TOKEN)).toBe(false);
    expect(sameSecret("x", TOKEN)).toBe(false);
    expect(sameSecret(TOKEN, TOKEN)).toBe(true);
  });
});

describe("bridge server", () => {
  it("answers the healthcheck without a token, and nothing else", async () => {
    const base = await listening();
    const health = await fetch(`${base}/health`);
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ status: "ok" });
    expect((await fetch(`${base}/mcp`, { method: "POST" })).status).toBe(401);
    expect((await post(base, "{}", "y".repeat(32))).status).toBe(401);
    expect((await fetch(`${base}/other`)).status).toBe(404);
  });

  it("speaks the pinned revision and serves the project's tools", async () => {
    const client = await connected(await listening());
    expect(client.getNegotiatedProtocolVersion()).toBe(PROTOCOL_VERSION);
    const { tools } = await client.listTools();
    expect(tools.map((t) => [t.name, t.annotations?.readOnlyHint])).toEqual([["ping", true]]);
    const result = await client.callTool({ name: "ping", arguments: {} });
    expect(result.content).toEqual([{ type: "text", text: "pong" }]);
  });

  it("serves a 2025 client by default, and refuses it in strict mode", async () => {
    const initialize = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "old", version: "1.0.0" },
      },
    });
    const served = await post(await listening(), initialize);
    expect(served.status).toBe(200);
    expect(await served.text()).toContain('"protocolVersion":"2025-06-18"');

    const refused = await post(await listening({ legacy: "reject" }), initialize);
    expect(refused.status).toBe(400);
    expect(await refused.json()).toMatchObject({
      error: { data: { supported: [PROTOCOL_VERSION] } },
    });
  });

  it("serves the project's routes behind the token", async () => {
    const base = await listening({
      routes: {
        "/status": () => Promise.resolve({ checkin: "done" }),
        "/broken": () => {
          throw new Error("boom");
        },
      },
    });
    const get = (path: string, token = TOKEN) =>
      fetch(`${base}${path}`, { headers: { [TOKEN_HEADER]: token } });
    expect((await get("/status", "y".repeat(32))).status).toBe(401);
    const status = await get("/status?fresh=1");
    expect(status.status).toBe(200);
    expect(await status.json()).toEqual({ checkin: "done" });
    const broken = await get("/broken");
    expect(broken.status).toBe(500);
    expect(await broken.json()).toEqual({ error: "Internal error." });
    expect((await get("/toString")).status).toBe(404);
  });

  it("bounds the body and rejects what is not JSON", async () => {
    const base = await listening({ maxBodyBytes: 1024 });
    const big = await post(base, JSON.stringify({ pad: "x".repeat(2048) }));
    expect(big.status).toBe(413);
    expect(await big.json()).toEqual({ error: "Request body too large." });
    expect((await post(base, "{not json")).status).toBe(400);
  });
});

describe("optional gateway search", () => {
  async function searchClient() {
    return connected(
      await listening({
        buildServer() {
          const server = buildServer();
          registerSearch(server, (query, take) =>
            query === "café moulu"
              ? [
                  {
                    id: "receipt:abc",
                    title: "Ticket Lidl du 2026-12-12",
                    snippet: "Café moulu",
                    date: "2026-12-12",
                    open: { tool: "receipt", args: { id: "abc" } },
                  },
                  { id: "receipt:def", title: "Ticket", snippet: "Café moulu" },
                ].slice(0, take)
              : [],
          );
          return server;
        },
      }),
    );
  }

  it("advertises strict schemas and pages local hits with optional links", async () => {
    const client = await searchClient();
    const name = "homelab_search_v1";
    const tool = (await client.listTools()).tools.find((t) => t.name === name);
    expect(tool).toMatchObject({
      annotations: { readOnlyHint: true, openWorldHint: false },
      inputSchema: { additionalProperties: false, required: ["query", "limit"] },
      outputSchema: { additionalProperties: false, required: ["hits", "more"] },
    });
    const page = async (query: string, limit: number) =>
      (await client.callTool({ name, arguments: { query, limit } })).structuredContent;
    expect(await page(" café moulu ", 1)).toEqual({
      hits: [
        {
          id: "receipt:abc",
          title: "Ticket Lidl du 2026-12-12",
          snippet: "Café moulu",
          date: "2026-12-12",
          open: { tool: "receipt", args: { id: "abc" } },
        },
      ],
      more: true,
    });
    expect(await page("café moulu", 2)).toMatchObject({
      hits: [{ id: "receipt:abc" }, { id: "receipt:def" }],
      more: false,
    });
    expect(await page("a".repeat(256), 20)).toEqual({ hits: [], more: false });
  });

  it("rejects malformed or out-of-range requests", async () => {
    const client = await searchClient();
    for (const args of [
      { query: "a" },
      { limit: 1 },
      { query: " ", limit: 1 },
      { query: "a".repeat(257), limit: 1 },
      { query: "a", limit: 1, extra: true },
      ...[0, 1.5, 21].map((limit) => ({ query: "a", limit })),
    ]) {
      const result = await client.callTool({ name: "homelab_search_v1", arguments: args });
      expect(result.isError).toBe(true);
    }
  });
});
