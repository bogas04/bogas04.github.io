import { expect, test } from "@playwright/test";

test("blog loads ten posts at a time and restores them on return", async ({ page }) => {
  await page.goto("/blog/");
  await page.waitForFunction(() => Boolean(Reflect.get(window, "next")?.router?.isReady));
  const posts = page.getByRole("list", { name: "Blog posts" }).locator(":scope > li");
  await expect(posts).toHaveCount(10);
  const load = page.getByRole("button", { name: "Load more posts" });
  await load.click();
  await expect(posts).toHaveCount(20);
  const oldPost = posts.nth(11).getByRole("link").first();
  await oldPost.scrollIntoViewIfNeeded();
  const scrollBefore = await page.evaluate(() => window.scrollY);
  await oldPost.click();
  await expect(page).toHaveURL(/\/blog\/2025\//);
  await page.goBack();
  await expect(page).toHaveURL(/\/blog\/?$/);
  await expect(posts).toHaveCount(20);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrollBefore - 100);
  await load.click();
  await expect(posts).toHaveCount(23);
  await expect(load).toHaveCount(0);
});

test("year archives remain available without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/blog/");
  await expect(page.getByRole("button", { name: "Load more posts" })).toBeHidden();
  await page.getByRole("navigation", { name: "Blog archives" }).getByRole("link", { name: "2020" }).click();
  await expect(page.getByRole("heading", { name: "Effective Remote Communication" })).toBeVisible();
  await context.close();
});
