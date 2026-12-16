import assert from "node:assert/strict";
import { test } from "node:test";
import { listPosts, parsePost } from "./posts.ts";

const ok = { title: "A", date: "2026-01-02", summary: "s" };

test("drafts are hidden; newest first", () => {
  const posts = [
    parsePost("old", ok, ""),
    parsePost("draft", { ...ok, date: "2026-03-01", draft: true }, ""),
    parsePost("new", { ...ok, date: "2026-02-01" }, ""),
  ];
  assert.deepEqual(listPosts(posts, false).map((p) => p.slug), ["new", "old"]);
  assert.deepEqual(listPosts(posts, true).map((p) => p.slug), ["draft", "new", "old"]);
});

test("bad frontmatter throws", () => {
  assert.throws(() => parsePost("x", undefined, ""), /title|date/);
  assert.throws(() => parsePost("x", { ...ok, summary: "" }, ""), /summary/);
  assert.throws(() => parsePost("x", { ...ok, date: "2 Jan" }, ""), /YYYY-MM-DD/);
  assert.throws(() => parsePost("x", { ...ok, date: "2026-02-31" }, ""), /YYYY-MM-DD/);
  assert.throws(() => parsePost("x", { ...ok, draft: "true" }, ""), /draft/);
});

test("reading time counts the text, not the frontmatter", () => {
  const words = (n) => "word ".repeat(n);
  assert.equal(parsePost("x", ok, `---\nsummary: ${words(900)}\n---\n\n${words(220)}`).minutes, 1);
  assert.equal(parsePost("x", ok, words(221)).minutes, 2);
});
