import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import parse5 from "parse5";
import sharp from "sharp";

const output = path.resolve("out");
const manifest = JSON.parse(await readFile("gallery/generated/manifest.json", "utf8"));

test("published sitemap includes albums and excludes individual photos", async () => {
  const xml = await readFile(path.join(output, "sitemap.xml"), "utf8");
  const locations = new Set([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => {
    const url = match[1].replaceAll("&amp;", "&").replaceAll("&lt;", "<").replaceAll("&gt;", ">");
    return decodeURIComponent(new URL(url).pathname).replace(/\/$/, "");
  }));
  assert.ok(locations.has("/images"), "gallery index is missing");
  for (const album of manifest.albums) {
    assert.ok(locations.has(`/images/${album.id}`), `album missing: ${album.id}`);
  }
  for (const image of manifest.images) {
    assert.ok(!locations.has(decodeURIComponent(image.photoUrl).replace(/\/$/, "")), `photo included: ${image.photoUrl}`);
  }
});

test("published feed previews stay small and resolve to 240px WebP files", async () => {
  const html = await readFile(path.join(output, "feeds/index.html"), "utf8");
  const document = parse5.parse(html);
  const sources = [];
  const visit = (node) => {
    if (node.tagName === "img") {
      const src = node.attrs.find((attribute) => attribute.name === "src")?.value;
      if (src?.startsWith("/feed-previews/")) sources.push(src);
    }
    for (const child of node.childNodes || []) visit(child);
  };
  visit(document);
  const expected = [false, true].reduce((sum, screenshots) => sum + Math.min(3, manifest.images.filter((image) => (image.category === "screenshots") === screenshots).length), 0);
  assert.equal(sources.length, expected, "unexpected number of feed previews");
  assert.equal(new Set(sources).size, sources.length, "feed previews must have distinct URLs");
  let total = 0;
  for (const src of sources) {
    const file = path.join(output, decodeURIComponent(src));
    const size = (await stat(file)).size;
    total += size;
    assert.ok(size <= 64 * 1024, `${src} exceeds 64 KiB`);
    const metadata = await sharp(file).metadata();
    assert.equal(metadata.format, "webp", `${src} is not WebP`);
    assert.equal(metadata.width, 240);
    assert.equal(metadata.height, 240);
  }
  assert.ok(total <= 256 * 1024, `feed previews exceed the 256 KiB combined budget: ${total} bytes`);
});

test("home gallery tiles use small local WebP copies", async () => {
  const html = await readFile(path.join(output, "index.html"), "utf8");
  const urls = new Set(html.match(/\/feed-previews\/[^"<>]+?\.tile\.webp/g));
  assert.equal(urls.size, 3);
  let total = 0;
  for (const url of urls) {
    const file = path.join(output, decodeURIComponent(url));
    const { format, width, height } = await sharp(file).metadata();
    assert.equal(format, "webp");
    assert.ok(Math.max(width, height) <= 720);
    total += (await stat(file)).size;
  }
  assert.ok(total <= 256 * 1024, "home tile images exceed 256 KiB combined");
});
