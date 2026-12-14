import fs from "fs";
import path from "path";
// parse5 v6 does not ship TypeScript declarations.
// @ts-ignore
import * as parse5 from "parse5";
import { getBlogPost, getBlogPostSummaries, getNowPostSummaries } from "../src/utils/blog.ts";
import { getBlogPostPath } from "../src/utils/blogDate.ts";
import { getGalleryManifest } from "../src/utils/gallery-server.ts";
import { getGalleryFeedImages } from "../src/utils/gallery.ts";

const WEBSITE_URL = "https://bogas04.fyi";
const BLOG_URL = `${WEBSITE_URL}/blog`;
const RSS_SELF_URL = `${WEBSITE_URL}/blog.xml`;
const ATOM_SELF_URL = `${WEBSITE_URL}/blog.atom`;

interface RssItem {
  title: string;
  date: Date | null;
  description: string;
  content: string;
  link: string;
}

interface FeedInfo { title: string; description: string; url: string; rss: string; atom: string }

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function toCData(value: string): string {
  return "<![CDATA[" + value.replace(/\]\]>/g, "]]]]><![CDATA[>") + "]]>";
}

function toAbsoluteUrl(value: string, baseUrl: string): string {
  const trimmed = value.trim();
  if (!trimmed || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(trimmed)) return value;

  try {
    return new URL(trimmed, baseUrl).href;
  } catch (_) {
    return value;
  }
}

function absolutizeSrcset(value: string, baseUrl: string): string {
  return value
    .split(",")
    .map((candidate) => {
      const parts = candidate.trim().split(/\s+/);
      if (!parts[0]) return candidate;
      parts[0] = toAbsoluteUrl(parts[0], baseUrl);
      return parts.join(" ");
    })
    .join(", ");
}

function prepareContentHtml(html: string, itemUrl: string): string {
  const fragment = parse5.parseFragment(html);
  const urlAttributes = new Set(["src", "href", "poster", "action", "cite", "data"]);

  const visit = (node: any): void => {
    for (const attribute of node.attrs || []) {
      if (urlAttributes.has(attribute.name)) {
        attribute.value = toAbsoluteUrl(attribute.value, itemUrl);
      } else if (attribute.name === "srcset") {
        attribute.value = absolutizeSrcset(attribute.value, itemUrl);
      }
    }
    (node.childNodes || []).forEach(visit);
  };

  visit(fragment);
  return parse5.serialize(fragment);
}

function buildRss(items: RssItem[], feed: FeedInfo): string {
  const header = `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">\n<channel>\n` +
    `<title>${feed.title}</title>\n` +
    `<link>${feed.url}</link>\n` +
    `<description>${feed.description}</description>\n` +
    `<language>en-us</language>\n` +
    `<atom:link href="${feed.rss}" rel="self" type="application/rss+xml" />\n` +
    `<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>\n`;
  const body = items.map((item) =>
    `<item>\n<title>${toCData(item.title)}</title>\n<link>${escapeHtml(item.link)}</link>\n<guid>${escapeHtml(item.link)}</guid>\n${item.date ? `<pubDate>${item.date.toUTCString()}</pubDate>\n` : ""}<description>${toCData(item.description)}</description>\n<content:encoded>${toCData(prepareContentHtml(item.content, item.link))}</content:encoded>\n</item>\n`
  ).join("\n");

  return `${header}${body}</channel>\n</rss>\n`;
}

function buildAtom(items: RssItem[], feed: FeedInfo): string {
  const updatedAt = (items[0]?.date || new Date(0)).toISOString();
  const header = `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<feed xmlns="http://www.w3.org/2005/Atom">\n` +
    `<title>${feed.title}</title>\n` +
    `<id>${feed.url}</id>\n` +
    `<link href="${feed.url}" />\n` +
    `<link href="${feed.atom}" rel="self" type="application/atom+xml" />\n` +
    `<author><name>Divjot Singh</name></author>\n` +
    `<updated>${updatedAt}</updated>\n` +
    `<subtitle>${feed.description}</subtitle>\n`;
  const body = items.map((item) => {
    const publishedAt = (item.date || new Date(0)).toISOString();

    return `<entry>\n<title>${toCData(item.title)}</title>\n<id>${escapeHtml(item.link)}</id>\n<link href="${escapeHtml(item.link)}" />\n<updated>${publishedAt}</updated>\n${item.date ? `<published>${publishedAt}</published>\n` : ""}<summary type="html">${toCData(item.description)}</summary>\n<content type="html">${toCData(prepareContentHtml(item.content, item.link))}</content>\n</entry>\n`;
  }).join("\n");

  return `${header}${body}</feed>\n`;
}

function main(): void {
  const drafts = getBlogPostSummaries(true).filter((post) => post.isDraft);
  const posts: RssItem[] = getBlogPostSummaries().slice(0, 20)
    .map((post) => getBlogPost(post.fileName)!)
    .map((post) => ({
    title: post.title || post.slug || "Untitled post",
    date: new Date(post.date),
    description: post.description || "",
    content: post.html,
    link: `${WEBSITE_URL}${getBlogPostPath(post)}`,
    }));

  posts.sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
  const recentPosts = posts.slice(0, 20);
  const rssOutputPath = path.join(process.cwd(), "out", "blog.xml");
  const atomOutputPath = path.join(process.cwd(), "out", "blog.atom");
  const draftPreviewOutputPath = path.join(
    process.cwd(),
    "out",
    "_be-more-vulnerable.json"
  );
  const blogFeed = { title: "divjot — blog", description: "My thoughts on work, life and world.", url: BLOG_URL, rss: RSS_SELF_URL, atom: ATOM_SELF_URL };
  fs.writeFileSync(rssOutputPath, buildRss(recentPosts, { ...blogFeed, url: WEBSITE_URL }), "utf8");
  const nowItems: RssItem[] = getNowPostSummaries().slice(0, 20).map((summary) => getBlogPost(summary.fileName)!).map((post) => ({
    title: post.title || post.slug || "Untitled update",
    date: new Date(post.date),
    description: post.description || "",
    content: post.html,
    link: `${WEBSITE_URL}/now/${encodeURIComponent(post.slug)}`,
  }));
  const nowFeed = {
    title: "divjot — now", description: "What I am up to right now.",
    url: `${WEBSITE_URL}/now`, rss: `${WEBSITE_URL}/now.xml`, atom: `${WEBSITE_URL}/now.atom`,
  };
  if (!fs.existsSync(path.join(process.cwd(), "gallery", "generated", "manifest.json"))) {
    throw new Error("Gallery manifest missing; run bun run gallery:build before generating feeds.");
  }
  const gallery = getGalleryManifest();
  const galleryItems = (screenshots: boolean): RssItem[] => getGalleryFeedImages(gallery, screenshots).map(({ image, date }) => {
    const caption = image.caption || image.alt;
    const content = `<p><img src="${escapeHtml(image.displayUrl)}" alt="${escapeHtml(image.alt)}" /></p>${caption ? `<p>${escapeHtml(caption)}</p>` : ""}`;
    return {
      title: image.title, date, description: prepareContentHtml(content, `${WEBSITE_URL}${image.photoUrl}`),
      content,
      link: `${WEBSITE_URL}${image.photoUrl}`,
    };
  });
  const imageFeed = { title: "divjot — images", description: "Photos from my image gallery.", url: `${WEBSITE_URL}/images/`, rss: `${WEBSITE_URL}/images.xml`, atom: `${WEBSITE_URL}/images.atom` };
  const screenshotFeed = { title: "divjot — game screenshots", description: "Game screenshots from my image gallery.", url: `${WEBSITE_URL}/images/screenshots/`, rss: `${WEBSITE_URL}/screenshots.xml`, atom: `${WEBSITE_URL}/screenshots.atom` };
  fs.writeFileSync(atomOutputPath, buildAtom(recentPosts, blogFeed), "utf8");
  for (const [name, items, feed] of [["now", nowItems.slice(0, 20), nowFeed], ["images", galleryItems(false), imageFeed], ["screenshots", galleryItems(true), screenshotFeed]] as const) {
    fs.writeFileSync(path.join(process.cwd(), "out", `${name}.xml`), buildRss(items, feed), "utf8");
    fs.writeFileSync(path.join(process.cwd(), "out", `${name}.atom`), buildAtom(items, feed), "utf8");
    console.log(`Wrote ${name} RSS and Atom feeds`);
  }
  fs.writeFileSync(draftPreviewOutputPath, JSON.stringify(drafts), "utf8");
  console.log("Wrote RSS to", rssOutputPath);
  console.log("Wrote Atom to", atomOutputPath);
  console.log("Wrote draft preview data to", draftPreviewOutputPath);
}

main();
