import assert from "node:assert/strict";
import test from "node:test";
import { toMarkdown } from "../../src/utils/index.ts";
import { getBlogPost } from "../../src/utils/blog.ts";

test("embeds explicitly marked YouTube links and keeps the original link", () => {
  const html = toMarkdown('[Watch the original video](https://www.youtube.com/shorts/AI7-GsQF2b8 "Embed video"). Caption');
  assert.match(html, /class="blog-video blog-video-portrait"/);
  assert.match(html, /src="https:\/\/www\.youtube-nocookie\.com\/embed\/AI7-GsQF2b8"/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /href="https:\/\/www\.youtube\.com\/shorts\/AI7-GsQF2b8"/);
  assert.doesNotMatch(toMarkdown('[Watch the original video](https://example.com/watch?v=AI7-GsQF2b8 "Embed video")'), /<iframe/);
  assert.doesNotMatch(toMarkdown('[Watch the original video](https://www.youtube.com/shorts/AI7-GsQF2b8)'), /<iframe/);
});

test("the archived videos and startup contents links render", () => {
  const post = getBlogPost("What startup performance at udaan taught me.md");
  const startup = post.html;
  const stutter = getBlogPost("How we fixed a 2 second React Native stutter at udaan.md").html;
  assert.equal((startup.match(/<iframe\b/g) || []).length, 4);
  assert.equal((stutter.match(/<iframe\b/g) || []).length, 3);
  assert.equal(post.tableOfContents.length, 16);
  assert.deepEqual(post.tableOfContents.slice(0, 3).map(({ depth }) => depth), [0, 0, 1]);
  assert.ok(getBlogPost("How we fixed a 2 second React Native stutter at udaan.md").tableOfContents.some(({ href, label }) => href === "#tldr" && label === "TL;DR"));
  assert.equal(getBlogPost("Layoffs and last working days.md").tableOfContents.length, 0);
  assert.ok(startup.indexOf('id="contents"') < startup.indexOf("Originally published"));
  assert.match(startup, /href="#part-1-lets-dive-deep"[\s\S]*?<ul>[\s\S]*?href="#measure-twice-cut-once"/);
  for (const match of startup.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(startup.includes(`id="${match[1]}"`), `Missing heading: ${match[1]}`);
  }
});
