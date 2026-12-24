import type { McpServer } from "@modelcontextprotocol/server";

/** Where a gateway reads what the server wants announced on its user's devices. */
export const NOTICES_URI = "homelab://notices";
const JSON_TYPE = "application/json";

const MAX_NOTICES = 50;
const MAX_LINES = 4;
const MAX_TITLE = 80;
const MAX_LINE = 120;

/** What the user ticks, or not, on each device. */
export interface NoticeTopic<Id extends string = string> {
  /** Lowercase letters, digits and dashes, 40 characters at most. Never change it: choices hang on it. */
  id: Id;
  title: string;
  description?: string;
}

export interface Notice<Topic extends string = string> {
  /** Stable and never reused: each id is announced once. */
  id: string;
  topic: Topic;
  /** The news itself, not the name of the service. A phone shows about 45 characters. */
  title: string;
  /** Up to 4 short lines, one fact each. */
  lines?: readonly string[];
  /** When it happened. Ahead of now, it is announced then. */
  at: Date;
  /** Not worth announcing after this. */
  until?: Date;
  tone?: "info" | "good" | "warn";
  /** The resource of this server that shows more. */
  page?: string;
  /** An https picture. */
  image?: string;
  /** A direct https way to act on it; the label holds in 24 characters. */
  link?: { label: string; href: string };
}

const clip = (text: string, max: number): string => {
  const chars = Array.from(text.replace(/[\p{Cc}\s]+/gu, " ").trim());
  return chars.length > max
    ? `${chars
        .slice(0, max - 1)
        .join("")
        .trimEnd()}…`
    : chars.join("");
};

/** The body the gateway reads: newest first, texts cut to what a notification holds. */
export function noticesBody<Topic extends string>(
  topics: readonly NoticeTopic<Topic>[],
  notices: readonly Notice<NoInfer<Topic>>[],
): string {
  return JSON.stringify({
    topics,
    notices: [...notices]
      .sort((a, b) => b.at.getTime() - a.at.getTime())
      .slice(0, MAX_NOTICES)
      .map(({ title, lines, link, ...rest }) => ({
        ...rest,
        title: clip(title, MAX_TITLE),
        ...(lines && {
          lines: lines
            .map((line) => clip(line, MAX_LINE))
            .filter(Boolean)
            .slice(0, MAX_LINES),
        }),
        ...(link && { link: { ...link, label: clip(link.label, 24) } }),
      })),
  });
}

/**
 * Declare what this server announces. `current` returns what there is to say now, recent notices
 * included: the gateway polls it, tells what is new by its id, and does the sending.
 */
export function registerNotices<const Topic extends string>(
  server: McpServer,
  topics: readonly NoticeTopic<Topic>[],
  current: () => readonly Notice<NoInfer<Topic>>[] | Promise<readonly Notice<NoInfer<Topic>>[]>,
): void {
  server.registerResource(
    "notices",
    NOTICES_URI,
    { title: "Notices", description: "What to announce, by topic.", mimeType: JSON_TYPE },
    async (uri) => ({
      contents: [
        { uri: uri.href, mimeType: JSON_TYPE, text: noticesBody(topics, await current()) },
      ],
    }),
  );
}
