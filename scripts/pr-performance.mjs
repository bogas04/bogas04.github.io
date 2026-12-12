import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import parse5 from "parse5";

const [base, candidate, reports, lighthouse] = process.argv.slice(2);
mkdirSync(reports, { recursive: true });

function measure(root) {
  const pages = new Map();
  const cache = new Map();
  function size(path) {
    if (!cache.has(path)) {
      const file = readFileSync(join(root, path));
      cache.set(path, { bytes: file.length, gzip: gzipSync(file).length });
    }
    return cache.get(path);
  }

  for (const file of readdirSync(root, { recursive: true })) {
    if (!file.endsWith(".html")) continue;
    const js = new Set(), css = new Set();
    function visit(node) {
      if (node.tagName === "script" || node.tagName === "link") {
        const attrs = Object.fromEntries(node.attrs.map(a => [a.name, a.value]));
        const script = node.tagName === "script";
        const url = script ? attrs.src : attrs.rel === "stylesheet" && attrs.href;
        if (url && url.startsWith("/") && !url.startsWith("//")) {
          (script ? js : css).add(decodeURIComponent(new URL(url, "http://localhost").pathname));
        }
      }
      node.childNodes?.forEach(visit);
    }
    visit(parse5.parse(readFileSync(join(root, file), "utf8")));
    const sum = (files, key) => [...files].reduce((n, path) => n + size(path)[key], 0);
    const html = size(file).gzip;
    const javascript = sum(js, "gzip"), styles = sum(css, "gzip");
    const route = "/" + file.replace(/(^|\/)index\.html$/, "$1");
    pages.set(route, { html, javascript, styles, total: html + javascript + styles,
      raw: size(file).bytes + sum(js, "bytes") + sum(css, "bytes") });
  }
  if (!pages.has("/")) throw new Error("Missing homepage in " + root);
  return pages;
}

const before = measure(base), after = measure(candidate);
const routes = [...new Set([...before.keys(), ...after.keys()])].sort();
const changes = routes.map(route => {
  const main = before.get(route), pr = after.get(route);
  return { route, main, pr, delta: main && pr ? pr.total - main.total : null };
});
writeFileSync(join(reports, "pages.json"), JSON.stringify(changes, null, 2));
const kib = n => n == null ? "—" : (n / 1024).toFixed(1);
const signed = n => (n > 0 ? "+" : "") + n;
console.log("## Initial page sizes (KiB gzip)\n");
console.log("Page | Main | PR | Change | PR HTML | PR JS | JS change | PR CSS");
console.log("---|---:|---:|---:|---:|---:|---:|---:");
for (const { route, main, pr, delta } of changes) {
  if (!/^\/[^/]*\/?$/.test(route) || route === "/404.html") continue;
  const change = delta == null ? (pr ? "new" : "removed") : signed(kib(delta));
  console.log([`\`${route}\``, kib(main?.total), kib(pr?.total), change,
    kib(pr?.html), kib(pr?.javascript), main && pr ? signed(kib(pr.javascript - main.javascript)) : "—", kib(pr?.styles)].join(" | "));
}
console.log("\nIncludes local scripts and stylesheets once per page. Excludes media, fonts, third parties and later requests. See pages.json for all routes and raw byte totals.\n");

if (lighthouse) {
  console.log("## Lighthouse mobile performance\n");
  console.log("Page | Main | PR | Change | Main LCP | PR LCP | PR CLS | Main transfer (KiB) | PR transfer (KiB)");
  console.log("---|---:|---:|---:|---:|---:|---:|---:|---:");
  for (const route of ["/", "/blog/", "/images/", "/now/", "/plays/", "/slashes/", "/feeds/"]) {
    if (!before.has(route) || !after.has(route)) continue;
    const [a, b] = ["main", "pr"].map((label, i) => {
      const path = join(reports, label + "-" + (route.split("/")[1] || "home") + ".json");
      execFileSync(process.execPath, [lighthouse, "http://127.0.0.1:" + (4190 + i) + route,
        "--only-categories=performance", "--output=json", "--output-path=" + path,
        "--quiet", "--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage"],
        { stdio: "inherit", timeout: 120000 });
      const result = JSON.parse(readFileSync(path, "utf8"));
      const score = result.categories.performance.score;
      if (score == null || result.runtimeError) throw new Error("Incomplete audit of " + route);
      return { score: Math.round(score * 100),
        lcp: (result.audits["largest-contentful-paint"].numericValue / 1000).toFixed(2) + "s",
        transfer: kib(result.audits["total-byte-weight"].numericValue),
        cls: result.audits["cumulative-layout-shift"].numericValue.toFixed(3) };
    });
    console.log([route, a.score, b.score, signed(b.score - a.score), a.lcp, b.lcp, b.cls, a.transfer, b.transfer].join(" | "));
  }
}
