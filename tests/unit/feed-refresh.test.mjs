import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../../scripts/refresh-friend-updates.ts", import.meta.url));

test("refresh retains failed sources, replaces successful ones, and removes deleted sources", () => {
  const root = mkdtempSync(path.join(tmpdir(), "feed-refresh-"));
  try {
    const data = path.join(root, "src/data");
    mkdirSync(data, { recursive: true });
    const sources = ["Failed", "Updated", "Empty", "Bad response"].map((name) => ({ name, url: `https://example.com/${encodeURIComponent(name)}`, feedUrl: `https://example.com/${encodeURIComponent(name)}` }));
    writeFileSync(path.join(data, "now-social.json"), JSON.stringify({ friends: [sources[0]] }));
    writeFileSync(path.join(data, "following.json"), JSON.stringify(sources));
    const old = (author) => ({ author, title: `Old ${author}`, url: `https://example.com/old-${author}`, publishedAt: null });
    writeFileSync(path.join(data, "friend-updates.json"), JSON.stringify({ items: [old("Failed")] }));
    writeFileSync(path.join(data, "following-updates.json"), JSON.stringify({ items: [...sources.map((s) => old(s.name)), old("Removed")] }));
    const preload = path.join(root, "mock.mjs");
    writeFileSync(preload, `globalThis.fetch = async (url) => {
      if (url.endsWith('/Failed')) throw new Error('offline');
      if (url.endsWith('/Bad%20response')) return new Response('<html>unavailable</html>');
      if (url.endsWith('/Empty')) return new Response('<rss><channel></channel></rss>');
      return new Response('<rss><channel><item><title>New post</title><link>https://example.com/new</link><pubDate>Sun, 29 Nov 2026 00:00:00 GMT</pubDate></item></channel></rss>');
    };`);
    const run = spawnSync(process.execPath, ["--no-warnings", "--import", preload, script], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    const following = JSON.parse(readFileSync(path.join(data, "following-updates.json"), "utf8")).items;
    assert.deepEqual(Object.fromEntries(following.map((item) => [item.author, item.title])), {
      Updated: "New post", Failed: "Old Failed", "Bad response": "Old Bad response",
    });
    assert.equal(JSON.parse(readFileSync(path.join(data, "friend-updates.json"), "utf8")).items[0].title, "Old Failed");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
