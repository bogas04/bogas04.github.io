import fs from "node:fs";
import path from "node:path";

type Friend = {
  name: string;
  url: string;
  feedUrl?: string;
};

type FeedItem = {
  author: string;
  title: string;
  url: string;
  publishedAt: string | null;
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

function decode(value: string) {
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

function element(xml: string, name: string) {
  return xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"))?.[1];
}

function attribute(xml: string, name: string) {
  return xml.match(new RegExp(`\\b${name}=["']([^"']+)["']`, "i"))?.[1];
}

function absoluteUrl(value: string | undefined, source: string) {
  if (!value) return undefined;
  try {
    const url = new URL(decode(value), source);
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

function parseFeed(feed: string, feedUrl: string, author: string): FeedItem[] {
  const entries = feed.match(/<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/gi) || [];

  return entries.flatMap((entry) => {
    const title = decode(element(entry, "title") || "");
    const linkElement = entry.match(/<link\b[^>]*>/i)?.[0];
    const url = absoluteUrl(
      element(entry, "link") || attribute(linkElement || "", "href"),
      feedUrl,
    );
    const date = decode(element(entry, "pubDate") || element(entry, "published") || element(entry, "updated") || "");
    const publishedAt = date && !Number.isNaN(Date.parse(date)) ? new Date(date).toISOString() : null;

    return title && url ? [{ author, title, url, publishedAt }] : [];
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
    return parseFeed(feed, feedUrl, friend.name)
      .sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));
  } catch (error) {
    console.warn(`Could not refresh ${friend.name}: ${String(error)}`);
    return undefined;
  }
}

function previousItems(file: string): FeedItem[] {
  try {
    const snapshot = JSON.parse(fs.readFileSync(file, "utf8"));
    return Array.isArray(snapshot.items) ? snapshot.items : [];
  } catch {
    return [];
  }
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
  fs.writeFileSync(outputPath, `${JSON.stringify({ updatedAt: new Date().toISOString(), items: updates }, null, 2)}\n`);
  console.log(`Wrote ${updates.length} friend updates`);

  const following = JSON.parse(fs.readFileSync(followingPath, "utf8")) as Friend[];
  const followedUpdates: FeedItem[] = [];
  const previousFollowing = previousItems(followingOutputPath);
  for (let offset = 0; offset < following.length; offset += 4) {
    const batch = await Promise.all(following.slice(offset, offset + 4).map(refreshSource));
    followedUpdates.push(...batch.flatMap((items, index) => (items ?? previousFollowing.filter((item) => item.author === following[offset + index].name)).slice(0, 20)));
  }
  followedUpdates.sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));
  fs.writeFileSync(followingOutputPath, `${JSON.stringify({ updatedAt: new Date().toISOString(), items: followedUpdates }, null, 2)}\n`);
  console.log(`Wrote ${followedUpdates.length} following updates`);
}

main();
