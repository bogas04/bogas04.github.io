import fs from "fs";
// @ts-ignore parse5 6 does not include TypeScript declarations.
import parse5 from "parse5";

import {
  toMarkdown,
  parseHead,
  linkBlogImages,
} from "./index.ts";
import type { IBlogPostMeta } from "./index.ts";

import path from "path";
import { getBlogTagSlug } from "./blogTag.ts";
import { getReadingTimeMinutes } from "./blogReadingTime.ts";

export const NOW_TAG = "now";

export interface IBlogPost extends IBlogPostMeta {
  html: string;
  image: string | null;
  isDraft?: boolean;
  fileName: string;
  readingTimeMinutes: number;
  tableOfContents: { href: string; label: string; depth: number }[];
}

export interface IBlogPostSummary extends IBlogPostMeta {
  image: string | null;
  isDraft?: boolean;
  fileName: string;
  readingTimeMinutes: number;
}

interface BlogSource extends IBlogPostSummary {
  body: string;
}

let blogSources: BlogSource[] | undefined;
const renderedPosts = new Map<string, IBlogPost>();

function getBlogSources(): BlogSource[] {
  if (blogSources) return blogSources;

  const blogDataFolder = path.join(process.cwd(), "src", "blog");

  blogSources = fs
    .readdirSync(blogDataFolder)
    .filter((fileName) => /\.md$/.test(fileName))
    .map((fileName) => [
      fs.readFileSync(path.join(blogDataFolder, fileName), "utf-8"),
      fileName,
    ])
    .map(([content, fileName]) => {
      const frontMatter = content.match(
        /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/
      );
      if (!frontMatter) {
        throw new Error(`Invalid frontmatter in blog post: ${fileName}`);
      }

      const [, head, body] = frontMatter;
      const meta = parseHead(head);

      return {
        ...meta,
        isDraft: isDraft(fileName),
        image: getHeroImageFromMarkdown(body),
        fileName,
        readingTimeMinutes: getReadingTimeMinutes(body),
        body,
      };
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return blogSources;
}

function shouldIncludePost(post: IBlogPostSummary, includeDrafts: boolean) {
  return includeDrafts || !post.isDraft;
}

function hasTag(post: IBlogPostSummary, tag: string) {
  const tags = Array.isArray(post.keywords)
    ? post.keywords
    : post.keywords
      ? [post.keywords]
      : [];

  return tags.some((keyword) => getBlogTagSlug(keyword) === tag);
}

export function getBlogPostSummaries(includeDrafts = false): IBlogPostSummary[] {
  return getBlogSources()
    .filter(
      (post) =>
        shouldIncludePost(post, includeDrafts) && !hasTag(post, NOW_TAG)
    )
    .map(({ body: _body, ...post }) => post);
}

/** Posts in this stream intentionally only appear under /now. */
export function getNowPostSummaries(includeDrafts = false): IBlogPostSummary[] {
  return getBlogSources()
    .filter(
      (post) => shouldIncludePost(post, includeDrafts) && hasTag(post, NOW_TAG)
    )
    .map(({ body: _body, ...post }) => post);
}

export function getNowPosts(includeDrafts = false): IBlogPost[] {
  return getNowPostSummaries(includeDrafts)
    .map((post) => getBlogPost(post.fileName))
    .filter((post): post is IBlogPost => Boolean(post));
}

export function getBlogPost(fileName: string): IBlogPost | undefined {
  const source = getBlogSources().find((post) => post.fileName === fileName);
  if (!source) return undefined;

  const cachedPost = renderedPosts.get(fileName);
  if (cachedPost) return cachedPost;

  const { body, ...summary } = source;
  const html = linkBlogImages(toMarkdown(body));
  const post = { ...summary, html, tableOfContents: getTableOfContents(html) };
  renderedPosts.set(fileName, post);
  return post;
}

function getTableOfContents(html: string): IBlogPost["tableOfContents"] {
  const fragment = parse5.parseFragment(html) as any;
  const blocks = fragment.childNodes as any[];
  const contentsIndex = blocks.findIndex((node) =>
    /^h[1-6]$/.test(node.tagName || "") &&
    node.attrs?.some((attr: any) => attr.name === "id" && attr.value === "contents")
  );
  const list = blocks.slice(contentsIndex + 1).find((node) => node.tagName);
  const entries: IBlogPost["tableOfContents"] = [];
  const text = (node: any): string => {
    if (node.attrs?.some((attr: any) => attr.name === "class" && /\bheading-permalink-(icon|standalone)\b/.test(attr.value))) return "";
    return node.value ?? (node.childNodes ?? []).map(text).join("");
  };
  const visit = (node: any, depth: number) => {
    if (node.tagName === "a") {
      const href = node.attrs?.find((attr: any) => attr.name === "href")?.value;
      if (href?.startsWith("#")) entries.push({ href, label: text(node), depth });
    }
    for (const child of node.childNodes ?? []) visit(child, depth + (child.tagName === "ul" ? 1 : 0));
  };
  if (contentsIndex >= 0 && list?.tagName === "ul") {
    visit(list, 0);
  } else {
    const headings = blocks.filter((node) => /^h[1-6]$/.test(node.tagName || "") && node.attrs?.some((attr: any) => attr.name === "id"));
    const topLevel = Math.min(...headings.map((node) => Number(node.tagName[1])));
    for (const node of headings) {
      const id = node.attrs.find((attr: any) => attr.name === "id").value;
      const label = text(node).trim();
      if (label) entries.push({ href: `#${id}`, label, depth: Number(node.tagName[1]) - topLevel });
    }
  }
  return entries;
}

export function getBlogPosts(includeDrafts = false): IBlogPost[] {
  return getBlogPostSummaries(includeDrafts)
    .map((post) => getBlogPost(post.fileName))
    .filter((post): post is IBlogPost => Boolean(post));
}

const isDraft = (fileName: string) => /^draft /.test(fileName);

function getHeroImageFromMarkdown(markdown: string): string | null {
  const markdownImage = markdown.match(/!\[[^\]]*\]\(<?([^\s)>]+)[^)]*\)/);
  if (markdownImage?.[1]) return markdownImage[1];

  const htmlImage = markdown.match(/<img\b[^>]*\bsrc=["']?([^\s"'>]+)/i);
  return htmlImage?.[1] || null;
}
