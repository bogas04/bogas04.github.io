import fs from "fs";
import path from "path";
import { getGalleryManifest } from "../src/utils/gallery-server.ts";

const WEBSITE_URL = "https://bogas04.fyi";
const OUTPUT_DIRECTORY = path.join(process.cwd(), "out");

function findHtmlFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return findHtmlFiles(entryPath);
    return entry.isFile() && entry.name.endsWith(".html") ? [entryPath] : [];
  });
}

function toPageUrl(filePath: string): string | null {
  const relativePath = path.relative(OUTPUT_DIRECTORY, filePath);
  const blockList = ["404.html", "yard-sale.html", "yard-sale", path.join("stats", "index.html"), path.join("random", "index.html"), "_next"];
  if (blockList.some((blocked) => relativePath === blocked || relativePath.startsWith(`${blocked}${path.sep}`))) return null;

  const pathname = relativePath
    .replace(/\\/g, "/")
    .replace(/(^|\/)index\.html$/, "$1")
    .replace(/\.html$/, "");

  return `${WEBSITE_URL}/${pathname}`.replace(/\/$/, "") || WEBSITE_URL;
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function main(): void {
  const manifestPath = path.join(process.cwd(), "gallery", "generated", "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error("Gallery manifest missing; run bun run gallery:build before generating the sitemap.");
  }
  // Photo routes can be nested at any depth, so use the manifest rather than
  // inferring which /images paths are albums from their number of segments.
  const photoPaths = new Set(getGalleryManifest().images.map((image) => decodeURIComponent(image.photoUrl).replace(/\/$/, "")));
  const urls = findHtmlFiles(OUTPUT_DIRECTORY)
    .map(toPageUrl)
    .filter((url): url is string => url !== null)
    .filter((url) => !photoPaths.has(decodeURIComponent(new URL(url).pathname).replace(/\/$/, "")))
    .sort();
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`),
    "</urlset>",
    "",
  ].join("\n");

  const outputPath = path.join(OUTPUT_DIRECTORY, "sitemap.xml");
  fs.writeFileSync(outputPath, sitemap, "utf8");
  console.log(`Wrote ${urls.length} URLs to ${outputPath}`);
}

main();
