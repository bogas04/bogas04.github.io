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
    const sources = ["Failed", "Updated", "Empty", "Bad response", "Group"].map((name) => ({ name, url: `https://example.com/site/${encodeURIComponent(name)}`, feedUrl: `https://example.com/${encodeURIComponent(name)}`, ...(name === "Group" ? { type: "group" } : {}) }));
    writeFileSync(path.join(data, "now-social.json"), JSON.stringify({ friends: [sources[0]] }));
    writeFileSync(path.join(data, "following.json"), JSON.stringify(sources));
    const old = (author) => ({ author, title: `Old ${author}&#039;s`, postAuthor: "Fran&ccedil;ois", summary: "Old &ldquo;summary&rdquo;", url: `https://example.com/old-${author}`, publishedAt: new Date().toISOString() });
    writeFileSync(path.join(data, "friend-updates.json"), JSON.stringify({ items: [old("Failed")] }));
    writeFileSync(path.join(data, "following-updates.json"), JSON.stringify({ icons: { Failed: "https://example.com/old.png", Removed: "https://example.com/removed.png" }, items: [...sources.map((s) => old(s.name)), old("Removed")] }));
    const preload = path.join(root, "mock.mjs");
    writeFileSync(preload, `globalThis.fetch = async (url) => {
      if (url.endsWith('/site/Failed')) throw new Error('offline');
      if (url.endsWith('/site/Empty')) return new Response(\`<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'><text>🐧</text></svg>">\`);
      if (url.endsWith('/site/Bad%20response')) return new Response('<link rel="icon" href="data:image/png;base64,aGVsbG8=">');
      if (url.includes('/site/')) return new Response('<link rel="shortcut icon" href="/icon.png">');
      if (url.endsWith('/icon.png')) return new Response('image', { headers: { 'content-type': 'image/png' } });
      if (url.endsWith('/Failed')) throw new Error('offline');
      if (url.endsWith('/Bad%20response')) return new Response('<html>unavailable</html>');
      if (url.endsWith('/Empty')) return new Response('<rss><channel></channel></rss>');
      if (url.endsWith('/Group')) return new Response('<feed><entry><title>Group post</title><link href="https://example.com/group"/><author><name>Alice &amp;#039;Smith&amp;#039;</name></author><summary type="html">&lt;p&gt;Hello &amp;amp; welcome&lt;/p&gt;&lt;script&gt;bad()&lt;/script&gt;</summary><published>' + new Date().toISOString() + '</published></entry><entry><title>Older group post</title><link href="https://example.com/older"/><published>' + new Date(Date.now() - 45 * 86400000).toISOString() + '</published></entry></feed>');
      return new Response('<rss><channel><item><title>New &#039;post&#x2019; &amp;amp; &amp;lt;test&amp;gt; &amp;mdash;</title><link>https://example.com/new</link><description><![CDATA[<p>From a friend</p>]]></description><pubDate>' + new Date().toUTCString() + '</pubDate></item></channel></rss>');
    };`);
    const run = spawnSync(process.execPath, ["--no-warnings", "--import", preload, script], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    const snapshot = JSON.parse(readFileSync(path.join(data, "following-updates.json"), "utf8"));
    const following = snapshot.items;
    assert.equal(snapshot.icons.Updated, "https://example.com/icon.png");
    assert.equal(snapshot.icons.Failed, "https://example.com/old.png");
    assert.equal(snapshot.icons.Group, "https://example.com/icon.png");
    assert.match(snapshot.icons.Empty, /^data:image\/svg\+xml,<svg.*🐧/);
    assert.equal(snapshot.icons["Bad response"], "data:image/png;base64,aGVsbG8=");
    assert.equal(snapshot.icons.Removed, undefined);
    assert.deepEqual(Object.fromEntries(following.filter((item) => item.title !== "Older group post").map((item) => [item.author, item.title])), {
      Updated: "New 'post’ & <test> —", Group: "Group post", Failed: "Old Failed's", "Bad response": "Old Bad response's",
    });
    assert.equal(following.find((item) => item.author === "Group").postAuthor, "Alice 'Smith'");
    assert.equal(following.find((item) => item.author === "Failed").postAuthor, "François");
    assert.equal(following.find((item) => item.author === "Failed").summary, "Old “summary”");
    assert.equal(following.find((item) => item.author === "Group").summary, "Hello & welcome");
    assert.equal(following.find((item) => item.author === "Updated").summary, "From a friend");
    assert.ok(following.some((item) => item.title === "Older group post"));
    assert.equal(JSON.parse(readFileSync(path.join(data, "friend-updates.json"), "utf8")).items[0].title, "Old Failed's");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
