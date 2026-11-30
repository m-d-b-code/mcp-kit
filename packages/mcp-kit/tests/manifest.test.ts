import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Projects install this package with `npm ci --omit=dev` in their images: whatever it depends on,
// peers included, ships to production. Tooling belongs to @m-d-b-code/mcp-kit-dev.
const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

describe("runtime package manifest", () => {
  it("depends on nothing", () => {
    expect(manifest.dependencies ?? {}).toEqual({});
  });

  it("only peers on the MCP SDK", () => {
    for (const name of Object.keys(manifest.peerDependencies ?? {})) {
      expect(name, name).toMatch(/^@modelcontextprotocol\//);
    }
  });
});
