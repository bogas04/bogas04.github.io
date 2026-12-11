import fs from "node:fs";
import path from "node:path";
// parse5 v6 does not ship TypeScript declarations.
// @ts-ignore
import * as parse5 from "parse5";

type Friend = {
  name: string;
  url: string;
  feedUrl?: string;
  type?: "individual" | "group";
};

type FeedItem = {
  author: string;
  title: string;
  url: string;
  publishedAt: string | null;
  postAuthor?: string;
  summary?: string;
};

const root = process.cwd();
const socialPath = path.join(root, "src", "data", "now-social.json");
const followingPath = path.join(root, "src", "data", "following.json");
const followingOutputPath = path.join(root, "src", "data", "following-updates.json");
const outputPath = path.join(root, "src", "data", "friend-updates.json");
const requestHeaders = {
  "user-agent": "bogas04.fyi friend updates (+https://bogas04.fyi/now)",
  accept: "application/atom+xml, application/rss+xml, application/xml, text/xml, text/html;q=0.9, */*;q=0.1",
};

function decodeUrl(value: string) {
  return value
    .replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeEntities(value: string) {
  // Parse as text so entity-encoded angle brackets cannot become markup.
  const fragment = parse5.parseFragment(value.replace(/</g, "&lt;"));
  return fragment.childNodes.map((node: { value?: string }) => node.value || "").join("");
}

function feedText(value: string) {
  const raw = value.replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1").replace(/<[^>]*>/g, "");
  return decodeEntities(decodeEntities(raw)).replace(/\s+/g, " ").trim();
}

function element(xml: string, name: string) {
  return xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"))?.[1];
}

function attribute(xml: string, name: string) {
  return xml.match(new RegExp(`\\b${name}=["']([^"']+)["']`, "i"))?.[1];
}

function summaryText(value: string) {
  function textContent(node: { nodeName?: string; value?: string; childNodes?: unknown[] }): string {
    if (node.nodeName === "script" || node.nodeName === "style") return "";
    if (node.nodeName === "#text") return node.value || "";
    return (node.childNodes || []).map((child) => textContent(child as typeof node)).join(" ");
  }
  const raw = value.replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1");
  const decoded = textContent(parse5.parseFragment(raw));
  const text = textContent(parse5.parseFragment(decoded)).replace(/\s+/g, " ").trim();
  return text.length > 600 ? `${text.slice(0, 597).trimEnd()}…` : text;
}

function absoluteUrl(value: string | undefined, source: string) {
  if (!value) return undefined;
  try {
    const url = new URL(decodeUrl(value), source);
    return ["http:", "https:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

async function fetchText(url: string) {
  const response = await fetch(url, {
    headers: requestHeaders,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.text();
}

async function findFeed(friend: Friend) {
  if (friend.feedUrl) return friend.feedUrl;

  const homepage = await fetchText(friend.url);
  const alternate = homepage.match(/<link[^>]+rel=["'][^"']*alternate[^"']*["'][^>]+>/gi)?.find((link) => /(?:rss|atom|xml)/i.test(link));
  const linkedFeed = alternate && absoluteUrl(attribute(alternate, "href"), friend.url);
  if (linkedFeed) return linkedFeed;

  for (const candidate of ["feed", "feed.xml", "rss.xml", "index.xml", "atom.xml"]) {
    const feedUrl = new URL(candidate, friend.url).href;
    try {
      const feed = await fetchText(feedUrl);
      if (/<(?:rss|feed)\b/i.test(feed)) return feedUrl;
    } catch {
      // A missing conventional feed path should not prevent other friends' updates.
    }
  }

  return undefined;
}

function parseFeed(feed: string, feedUrl: string, source: Friend): FeedItem[] {
  const entries = feed.match(/<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/gi) || [];

  return entries.flatMap((entry) => {
    const title = feedText(element(entry, "title") || "");
    const linkElement = entry.match(/<link\b[^>]*>/i)?.[0];
    const url = absoluteUrl(
      element(entry, "link") || attribute(linkElement || "", "href"),
      feedUrl,
    );
    const date = feedText(element(entry, "pubDate") || element(entry, "published") || element(entry, "updated") || "");
    const publishedAt = date && !Number.isNaN(Date.parse(date)) ? new Date(date).toISOString() : null;

    const authorElement = element(entry, "author");
    const postAuthor = source.type === "group"
      ? feedText(element(entry, "dc:creator") || (authorElement && (element(authorElement, "name") || authorElement)) || "")
      : "";
    const summary = summaryText(element(entry, "summary") || element(entry, "description") || element(entry, "content:encoded") || element(entry, "content") || "");
    return title && url ? [{ author: source.name, title, url, publishedAt, ...(postAuthor && postAuthor !== source.name ? { postAuthor } : {}), ...(summary ? { summary } : {}) }] : [];
  });
}

async function refreshSource(friend: Friend): Promise<FeedItem[] | undefined> {
  try {
    const feedUrl = await findFeed(friend);
    if (!feedUrl) {
      console.warn(`No RSS or Atom feed found for ${friend.name}`);
      return undefined;
    }
    const feed = await fetchText(feedUrl);
    if (!/<(?:rss|feed|rdf:RDF)\b/i.test(feed)) throw new Error("Response is not an RSS or Atom feed");
    return parseFeed(feed, feedUrl, friend)
      .sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));
  } catch (error) {
    console.warn(`Could not refresh ${friend.name}: ${String(error)}`);
    return undefined;
  }
}

function previousItems(file: string): FeedItem[] {
  try {
    const snapshot = JSON.parse(fs.readFileSync(file, "utf8"));
    return Array.isArray(snapshot.items) ? snapshot.items.map((item: FeedItem) => ({
      ...item,
      title: decodeEntities(item.title),
      ...(item.postAuthor ? { postAuthor: decodeEntities(item.postAuthor) } : {}),
      ...(item.summary ? { summary: decodeEntities(item.summary) } : {}),
    })) : [];
  } catch {
    return [];
  }
}

function previousIcons(file: string): Record<string, string> {
  try {
    const icons = JSON.parse(fs.readFileSync(file, "utf8")).icons;
    return icons && typeof icons === "object" && !Array.isArray(icons) ? icons : {};
  } catch {
    return {};
  }
}

async function findIcon(source: Friend): Promise<string | undefined> {
  try {
    const homepage = await fetchText(source.url);
    type Node = { nodeName?: string; attrs?: { name: string; value: string }[]; childNodes?: Node[] };
    function iconHref(node: Node): string | undefined {
      if (node.nodeName === "link") {
        const attrs = Object.fromEntries((node.attrs || []).map(({ name, value }) => [name, value]));
        if (/(?:^|\s)icon(?:\s|$)/i.test(attrs.rel || "") && attrs.href) return attrs.href;
      }
      for (const child of node.childNodes || []) {
        const href = iconHref(child);
        if (href) return href;
      }
      return undefined;
    }
    const href = iconHref(parse5.parse(homepage));
    if (href && href.length <= 8192 && /^data:image\/(?:png|gif|jpeg|webp|x-icon|vnd\.microsoft\.icon|svg\+xml)(?:;[a-z0-9=.-]+)*,/i.test(href)) return href;
    const url = absoluteUrl(href, source.url) || new URL("/favicon.ico", source.url).href;
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000), headers: { "user-agent": requestHeaders["user-agent"] } });
    if (response.ok && /^image\//i.test(response.headers.get("content-type") || "")) return url;
  } catch {
    // An unavailable favicon must not affect feed updates.
  }
  return undefined;
}

async function refreshIcons(sources: Friend[], file: string) {
  const previous = previousIcons(file);
  const icons: Record<string, string> = {};
  for (let offset = 0; offset < sources.length; offset += 4) {
    const batch = sources.slice(offset, offset + 4);
    const found = await Promise.all(batch.map(findIcon));
    batch.forEach((source, index) => {
      const icon = found[index] || previous[source.name];
      if (icon) icons[source.name] = icon;
    });
  }
  return icons;
}

async function main() {
  const { friends } = JSON.parse(fs.readFileSync(socialPath, "utf8")) as { friends: Friend[] };
  const updates: FeedItem[] = [];
  const previousFriends = previousItems(outputPath);

  for (let offset = 0; offset < friends.length; offset += 4) {
    const batch = await Promise.all(friends.slice(offset, offset + 4).map(refreshSource));
    updates.push(...batch.flatMap((items, index) => (items ?? previousFriends.filter((item) => item.author === friends[offset + index].name)).slice(0, 1)));
  }

  updates.sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));
  const friendIcons = await refreshIcons(friends, outputPath);
  fs.writeFileSync(outputPath, `${JSON.stringify({ updatedAt: new Date().toISOString(), icons: friendIcons, items: updates }, null, 2)}\n`);
  console.log(`Wrote ${updates.length} friend updates`);

  const following = JSON.parse(fs.readFileSync(followingPath, "utf8")) as Friend[];
  const followedUpdates: FeedItem[] = [];
  const previousFollowing = previousItems(followingOutputPath);
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  for (let offset = 0; offset < following.length; offset += 4) {
    const batch = await Promise.all(following.slice(offset, offset + 4).map(refreshSource));
    followedUpdates.push(...batch.flatMap((items, index) => {
      const available = (items ?? previousFollowing.filter((item) => item.author === following[offset + index].name)).filter((item) => item.publishedAt);
      return [...available.filter((item) => item.publishedAt! >= cutoff), ...available.filter((item) => item.publishedAt! < cutoff).slice(0, 100)];
    }));
  }
  followedUpdates.sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));
  const followingIcons = await refreshIcons(following, followingOutputPath);
  fs.writeFileSync(followingOutputPath, `${JSON.stringify({ updatedAt: new Date().toISOString(), icons: followingIcons, items: followedUpdates }, null, 2)}\n`);
  console.log(`Wrote ${followedUpdates.length} following updates`);
}

main();
