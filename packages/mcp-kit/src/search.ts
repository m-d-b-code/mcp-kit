import { fromJsonSchema, type McpServer } from "@modelcontextprotocol/server";

export interface SearchHit {
  id: string;
  title: string;
  snippet: string;
  date?: string;
  open?: { tool: string; args: Record<string, unknown> };
}

interface Request {
  query: string;
  limit: number;
}
interface Page {
  hits: SearchHit[];
  more: boolean;
}

const text = { type: "string", pattern: "\\S" };
const inputSchema = fromJsonSchema<Request>({
  type: "object",
  additionalProperties: false,
  required: ["query", "limit"],
  properties: {
    query: { ...text, minLength: 1, maxLength: 256 },
    limit: { type: "integer", minimum: 1, maximum: 20 },
  },
});
const outputSchema = fromJsonSchema<Page>({
  type: "object",
  additionalProperties: false,
  required: ["hits", "more"],
  properties: {
    more: { type: "boolean" },
    hits: {
      type: "array",
      maxItems: 20,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "title", "snippet"],
        properties: {
          id: { ...text, maxLength: 512 },
          title: text,
          snippet: text,
          date: { ...text, maxLength: 40, pattern: "^\\d{4}(-\\d{2}(-\\d{2}(T[0-9:.+Z-]+)?)?)?$" },
          open: {
            type: "object",
            additionalProperties: false,
            required: ["tool", "args"],
            properties: { tool: text, args: { type: "object" } },
          },
        },
      },
    },
  },
});

/** Return up to take ranked local hits. The extra row tells the gateway there is more. */
export function registerSearch(
  server: McpServer,
  find: (query: string, take: number) => readonly SearchHit[] | Promise<readonly SearchHit[]>,
): void {
  server.registerTool(
    "homelab_search_v1",
    {
      description: "Internal gateway search over local data.",
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
      inputSchema,
      outputSchema,
    },
    async ({ query, limit }) => {
      const rows = await find(query.trim(), limit + 1);
      return {
        content: [],
        structuredContent: { hits: rows.slice(0, limit), more: rows.length > limit },
      };
    },
  );
}
