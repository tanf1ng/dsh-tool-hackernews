/**
 * Smoke test for dsh-tool-hackernews. Uses a stub fetch so it runs offline.
 * Covers: Config defaults, client URL construction + payload parsing, text
 * formatting, plugin registration, and each tool's execute/render path.
 */
import assert from "node:assert/strict";
import { apply, Config, inject, name } from "../lib/index.js";
import { createHnClient } from "../lib/hn.js";
import { formatStories, formatItem } from "../lib/format.js";

let passed = 0;
async function ok(label, fn) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${label}`);
}

// --- fixtures (hoisted to top: functions below call them) ---
const twoHoursAgo = () => new Date(Date.now() - 2 * 3600 * 1000).toISOString();
function storyHit() {
  return {
    objectID: "12345",
    title: "Test story",
    url: "https://example.com",
    author: "pg",
    points: 100,
    num_comments: 42,
    created_at: twoHoursAgo(),
  };
}
function itemPayload() {
  return {
    id: 42,
    title: "Test story",
    url: "https://example.com",
    author: "pg",
    points: 100,
    created_at: twoHoursAgo(),
    text: "<p>Hello <b>world</b></p>",
    children: [
      { id: 1, author: "pg", created_at: twoHoursAgo(), text: "this is a comment", children: [] },
      { id: 2, author: "dang", created_at: twoHoursAgo(), text: "another one", children: [] },
    ],
  };
}

console.log("== Config defaults ==");
await ok("name is tool-hackernews", () => assert.equal(name, "tool-hackernews"));
await ok("inject declares tools", () => assert.deepEqual(inject, ["tools"]));
await ok("defaults applied", () => {
  const cfg = Config();
  assert.equal(cfg.registerTopStories, true);
  assert.equal(cfg.registerSearch, true);
  assert.equal(cfg.registerItem, true);
  assert.equal(cfg.topStoriesLimit, 10);
  assert.equal(cfg.searchLimit, 8);
  assert.equal(cfg.maxComments, 20);
  assert.equal(cfg.fetchTimeoutMs, 15000);
});
await ok("schema rejects bad bounds", () => {
  assert.throws(() => Config({ topStoriesLimit: 99 }));
  assert.throws(() => Config({ fetchTimeoutMs: 1 }));
});

console.log("== client (stub fetch) ==");
const recorded = [];
const stubFetch = async (url, init) => {
  recorded.push(url);
  if (url.includes("/search?tags=front_page")) {
    return { ok: true, status: 200, json: async () => ({ hits: [storyHit()] }) };
  }
  if (url.includes("/search?")) {
    return { ok: true, status: 200, json: async () => ({ hits: [storyHit()] }) };
  }
  if (url.includes("/items/42")) {
    return { ok: true, status: 200, json: async () => itemPayload() };
  }
  if (url.includes("/items/999")) {
    return { ok: true, status: 404, json: async () => ({ message: "Not Found" }) };
  }
  throw new Error(`unexpected url ${url}`);
};
const client = createHnClient({ fetchImpl: stubFetch, timeoutMs: 5000 });

await ok("topStories builds front_page query", async () => {
  const hits = await client.topStories(3);
  assert.equal(hits.length, 1);
  assert.match(recorded.at(-1), /tags=front_page&hitsPerPage=3/);
});
await ok("searchStories builds query with numeric filter", async () => {
  await client.searchStories("rust async", "story", 24, 5);
  const url = recorded.at(-1);
  assert.match(url, /query=rust\+async/);
  assert.match(url, /tags=story/);
  assert.match(url, /numericFilters=created_at_i%3E\d+/);
});
await ok("item parses nested payload", async () => {
  const item = await client.item(42);
  assert.equal(item.title, "Test story");
  assert.equal(item.children[0].author, "pg");
});
await ok("missing item maps to HN_NOT_FOUND", async () => {
  await assert.rejects(client.item(999), (err) => err.code === "HN_NOT_FOUND");
});

console.log("== formatting ==");
await ok("formatStories renders numbered bullets", () => {
  const text = formatStories([storyHit()]);
  assert.match(text, /^1\. \[Test story\]\(https:\/\/example\.com\)/);
  assert.match(text, /100 points, 42 comments, by pg/);
});
await ok("formatItem renders story + bounded comments", () => {
  const { text, shown, total } = formatItem(itemPayload(), 20);
  assert.match(text, /# Test story/);
  assert.match(text, /Link: https:\/\/example\.com \(id 42\)/);
  assert.match(text, /## Story text/);
  assert.match(text, /- \*\*pg \(2h ago\)\*\*: this is a comment/);
  assert.equal(total, 2);
  assert.equal(shown, 2);
});
await ok("formatItem caps comments", () => {
  const { shown, total } = formatItem(itemPayload(), 1);
  assert.equal(shown, 1);
  assert.equal(total, 2);
});

console.log("== plugin registration ==");
const registered = [];
const ctx = {
  tools: { register: (def) => registered.push(def) },
};
apply(ctx, Config());
await ok("registers exactly three tools", () => {
  assert.deepEqual(
    registered.map((d) => d.name),
    ["hn_top_stories", "hn_search", "hn_item"],
  );
});
await ok("tools carry timeoutMs", () => {
  for (const def of registered) assert.equal(def.timeoutMs, 15000);
});

console.log("== tool execute + render (stub client) ==");
for (const def of registered) {
  await ok(`${def.name} executes and renders`, async () => {
    const args = def.name === "hn_top_stories" ? {} : def.name === "hn_search" ? { query: "rust" } : { id: 42 };
    const value = await def.execute(args, { signal: new AbortController().signal });
    assert.ok(typeof value.text === "string" && value.text.length > 0);
    const blocks = def.output.render(args, value);
    assert.equal(blocks[0].type, "text");
  });
}

console.log(`\nAll ${passed} checks passed.`);
