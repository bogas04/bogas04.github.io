import { expect, test } from "@playwright/test";

test("comments load eagerly and the post links to them", async ({ page }) => {
  await page.route("https://utteranc.es/client.js", (route) => route.fulfill({
    contentType: "application/javascript",
    body: `document.currentScript.insertAdjacentHTML('afterend', '<div><iframe class="utterances-frame" loading="lazy" src="https://utteranc.es/test-frame"></iframe></div>');`,
  }));
  await page.route("https://utteranc.es/test-frame", (route) => route.fulfill({ contentType: "text/html", body: "Comments" }));
  const frameRequest = page.waitForResponse("https://utteranc.es/test-frame");
  await page.goto("/blog/2020/11/effective-remote-communication");
  await expect(page.getByRole("link", { name: /conversation/ })).toHaveAttribute("href", "#comments");
  await expect(page.locator("iframe.utterances-frame")).toHaveAttribute("loading", "eager");
  await frameRequest;
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("a stalled signed-in comments widget can be retried signed out", async ({ page }) => {
  await page.addInitScript(() => {
    if (window.top === window) localStorage.setItem("utterances-session", "dummy-session");
  });
  await page.route("https://utteranc.es/client.js", (route) => route.fulfill({
    contentType: "application/javascript",
    body: `document.currentScript.insertAdjacentHTML('afterend', '<div><iframe class="utterances-frame" loading="lazy"></iframe></div>');`,
  }));
  await page.goto("/blog/2020/11/effective-remote-communication");
  const retry = page.getByRole("button", { name: "Retry signed out" });
  await expect(retry).toBeVisible({ timeout: 12000 });
  await retry.click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("utterances-session"))).toBeNull();
  await expect(retry).toBeHidden();
  await expect(page.locator("iframe.utterances-frame")).toHaveCount(1);
});

test("blog listing hints the browser to prefetch post artwork", async ({ page }) => {
  await page.goto("/blog");
  const links = page.locator('head link[rel="prefetch"][as="image"]');
  await expect(links).toHaveCount(4);
  await expect(page.locator('head link[rel="prefetch"][as="script"][href="https://utteranc.es/client.js"]')).toHaveCount(1);
  await expect(page.locator("iframe.utterances-frame")).toHaveCount(0);
  const urls = await links.evaluateAll((elements) => elements.map((element) => element.getAttribute("href")).sort());
  expect(urls).toEqual([
    "/design/blog-botanical-5.webp",
    "/design/blog-botanical-8.webp",
    "/design/blog-botanical-hibiscus.webp",
    "/design/blog-botanical-trumpets.webp",
  ]);
});

test("blog listing, tag archive, post, and in-post image render", async ({ page }) => {
  await page.goto("/blog");
  await expect(page.getByRole("heading", { name: "bogas04's blog" })).toBeVisible();

  const firstTag = page.locator('[aria-label="Tags"] a').first();
  const tagUrl = await firstTag.getAttribute("href");
  expect(tagUrl).toMatch(/^\/blog\/tags\//);
  await page.goto(tagUrl!);
  await expect(page.getByText("Posts tagged", { exact: false })).toBeVisible();

  await page.goto("/blog/2020/11/effective-remote-communication");
  await expect(page.getByRole("heading", { name: "Effective Remote Communication" })).toBeVisible();
  const articleImage = page.locator(".blog-content img").first();
  await expect(articleImage).toBeVisible();
  await expect(articleImage).toHaveAttribute("src", /\/img\/blog\//);
  await expect(articleImage.locator("xpath=.."), "Blog images should link to their source file.").toHaveClass(/blog-image-link/);
});

test("syntax highlighting follows the system color scheme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/blog/2025/07/how-we-fixed-a-2-second-react-native-stutter-at-udaan");
  const block = page.locator(".blog-content pre[class*='language-']").first();
  const keyword = block.locator(".token.keyword").first();
  const inlineCode = page.locator(".blog-content p code").first();
  await expect(block).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(block).toHaveCSS("border-radius", "12px");
  await expect(keyword).toHaveCSS("color", "rgb(207, 34, 46)");
  await expect(inlineCode).toHaveCSS("background-color", "rgb(240, 240, 240)");

  await page.emulateMedia({ colorScheme: "dark" });
  await expect(block).toHaveCSS("background-color", "rgb(22, 27, 34)");
  await expect(block).toHaveCSS("border-radius", "12px");
  await expect(keyword).toHaveCSS("color", "rgb(255, 123, 114)");
  await expect(inlineCode).toHaveCSS("background-color", "rgb(53, 48, 61)");
  await expect(inlineCode).toHaveCSS("color", "rgb(230, 237, 243)");
});

test("links in prose after a quotation remain inline", async ({ page }) => {
  await page.goto("/blog/2023/08/what-startup-performance-at-udaan-taught-me");
  const paragraph = page.locator(".blog-content blockquote + p").filter({ hasText: "fine-grain reactivity" });
  const links = paragraph.locator("a");
  await expect(links).toHaveCount(3);
  for (const link of await links.all()) {
    await expect(link).toHaveCSS("display", "inline");
    expect(await link.evaluate((element) => getComputedStyle(element, "::before").content)).not.toContain("—");
  }
});

test("section rail is available on desktop and hidden on mobile", async ({ page }) => {
  await page.goto("/blog/2023/08/what-startup-performance-at-udaan-taught-me");
  const rail = page.getByRole("navigation", { name: "Jump to article sections", includeHidden: true });
  if (page.viewportSize()!.width >= 1024) {
    await expect(rail).toBeVisible();
    const backgroundLink = rail.getByRole("link", { name: "Background" });
    const marker = backgroundLink.locator('span[aria-hidden="true"]').first();
    await expect(marker).toHaveCSS("opacity", "0.6");
    await backgroundLink.hover();
    await expect(marker).toHaveCSS("opacity", "1");
    await backgroundLink.click();
    await expect(page).toHaveURL(/#background$/);
    await expect(page.locator("#background")).toBeInViewport();
    await expect(page.locator("#background")).toHaveCSS("scroll-margin-block-start", "64px");
  } else {
    await expect(rail).toBeHidden();
  }
});

test("section rail covers posts without a contents list or headings", async ({ page }) => {
  await page.goto("/blog/2025/07/how-we-fixed-a-2-second-react-native-stutter-at-udaan");
  const rail = page.getByRole("navigation", { name: "Jump to article sections", includeHidden: true });
  await expect(rail.locator('a[href="#tldr"]')).toHaveCount(1);
  await page.goto("/blog/2026/12/layoffs-and-last-working-days");
  await expect(rail.locator("a")).toHaveCount(2);
  await expect(rail.locator('a[href="#blog-article-start"]')).toHaveCount(1);
  await expect(rail.locator('a[href="#comments"]')).toHaveCount(1);
});

test("adjacent blog photos form a viewport-wide, scrollable carousel", async ({ page }) => {
  await page.goto("/blog/2016/11/living-in-suwon-korea");
  const carousel = page.getByRole("region", { name: "Post photos, scroll horizontally" }).first();
  await expect(carousel.locator("img")).toHaveCount(2);
  await expect(carousel.locator("img").first()).toBeVisible();
  const dimensions = await carousel.evaluate((element) => {
    const first = element.querySelector("img")!.getBoundingClientRect();
    const content = element.closest(".blog-content")!.getBoundingClientRect();
    return { width: element.getBoundingClientRect().width, viewport: window.innerWidth, left: first.left, contentLeft: content.left, scrollable: element.scrollWidth > element.clientWidth };
  });
  expect(Math.abs(dimensions.width - dimensions.viewport)).toBeLessThan(2);
  expect(Math.abs(dimensions.left - dimensions.contentLeft)).toBeLessThan(2);
  expect(dimensions.scrollable).toBe(true);
  await carousel.focus();
  await page.keyboard.press("End");
  await expect.poll(() => carousel.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
});

test("saved text size applies before hydration and remains adjustable", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("blog-font-step", "2"));
  await page.route(/\/_next\/static\/.*\.js(?:\?.*)?$/, (route) => route.abort());
  await page.goto("/blog", { waitUntil: "domcontentloaded" });
  const blog = page.locator(".blog-page");
  const sizes = await page.evaluate(() => ({
    body: parseFloat(getComputedStyle(document.body).fontSize),
    blog: parseFloat(getComputedStyle(document.querySelector(".blog-page")!).fontSize),
    controls: parseFloat(getComputedStyle(document.querySelector(".blog-view-reading-controls")!).fontSize),
  }));
  expect(sizes.blog).toBeCloseTo(sizes.body * 1.21, 1);
  expect(sizes.controls).toBeCloseTo(sizes.body, 1);

  await page.unrouteAll();
  await page.reload();
  await page.getByRole("button", { name: "Reset text size" }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("blog-font-step"))).toBeNull();
  await expect.poll(() => blog.evaluate((element) => getComputedStyle(element).fontSize))
    .toBe(`${sizes.body}px`);
});
