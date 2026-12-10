import { expect, test } from "@playwright/test";

test("comments load eagerly and the post links to them", async ({ page }) => {
  await page.route("https://utteranc.es/client.js", (route) => route.fulfill({
    contentType: "application/javascript",
    body: `document.currentScript.insertAdjacentHTML('afterend', '<div><iframe class="utterances-frame" loading="lazy"></iframe></div>');`,
  }));
  await page.goto("/blog/2020/11/effective-remote-communication");
  await expect(page.getByRole("link", { name: /conversation/ })).toHaveAttribute("href", "#comments");
  await expect(page.locator("iframe.utterances-frame")).toHaveAttribute("loading", "eager");
});

test("blog listing, tag archive, post, and in-post image render", async ({ page }) => {
  await page.goto("/blog");
  await expect(page.getByRole("heading", { name: "divjot's blog" })).toBeVisible();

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
