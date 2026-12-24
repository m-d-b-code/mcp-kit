import { describe, expect, it } from "vitest";

import { noticesBody, type Notice } from "../src/notices.js";

const TOPICS = [{ id: "arrival", title: "Parcel arrived" }] as const;
const at = new Date("2026-01-02T10:00:00Z");
const read = (notices: Notice<"arrival">[]) =>
  JSON.parse(noticesBody(TOPICS, notices)) as {
    topics: unknown[];
    notices: { id: string; title: string; lines?: string[]; at: string }[];
  };

describe("noticesBody", () => {
  it("declares its topics, with nothing to say too", () => {
    expect(read([])).toEqual({ topics: [{ id: "arrival", title: "Parcel arrived" }], notices: [] });
  });

  it("fits a notice to what a phone shows, newest first", () => {
    const { notices } = read([
      { id: "old", topic: "arrival", title: "Old", at: new Date(at.getTime() - 1) },
      {
        id: "new",
        topic: "arrival",
        title: `Two\nlines ${"x".repeat(100)}`,
        lines: ["a\tb", " ", "c", "d", "e", "f"],
        at,
      },
    ]);
    expect(notices.map((n) => n.id)).toEqual(["new", "old"]);
    const [first] = notices;
    expect(first?.title).toMatch(/^Two lines x+…$/);
    expect(first?.title).toHaveLength(80);
    expect(first?.lines).toEqual(["a b", "c", "d", "e"]);
    expect(first?.at).toBe("2026-01-02T10:00:00.000Z");
  });

  it("caps how many it sends", () => {
    const many = Array.from({ length: 60 }, (_, i) => ({
      id: String(i),
      topic: "arrival" as const,
      title: "x",
      at,
    }));
    expect(read(many).notices).toHaveLength(50);
  });
});
