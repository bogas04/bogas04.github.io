import { expect, test } from "@playwright/test";
import following from "../../src/data/following-updates.json";
import friends from "../../src/data/friend-updates.json";

test("a filtered feed loads older posts after its recent updates", async ({ page }) => {
  const source = "Just Good Shit";
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const older = following.items.find((item) => item.author === source && item.publishedAt && Date.parse(item.publishedAt) < cutoff);
  if (!older) throw new Error("Expected an older update in the feed snapshot");

  await page.goto("/now#following");
  await page.getByLabel("Filter following by source").selectOption(source);
  const olderTitle = page.getByRole("link", { name: older.title, exact: true });
  await expect(olderTitle).toHaveCount(0);
  const next = page.getByRole("button", { name: "next updates" });
  await next.scrollIntoViewIfNeeded();
  await next.evaluate((button) => button.addEventListener("click", () => Reflect.set(window, "scrollAtUpdateClick", window.scrollY), { once: true, capture: true }));
  await next.click();
  await expect(olderTitle).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(await page.evaluate(() => Reflect.get(window, "scrollAtUpdateClick")), 0);
});

test("scrapbook pagination keeps the reader's scroll position", async ({ page }) => {
  await page.goto("/now#my-updates");
  const entries = page.getByRole("list", { name: "My scrapbook entries" }).locator(":scope > li");
  const initialCount = await entries.count();
  expect(initialCount).toBe(10);
  const next = page.getByRole("button", { name: "next updates" });
  await next.scrollIntoViewIfNeeded();
  await next.evaluate((button) => button.addEventListener("click", () => Reflect.set(window, "scrollAtUpdateClick", window.scrollY), { once: true, capture: true }));
  await next.click();
  await expect(entries.nth(initialCount)).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(await page.evaluate(() => Reflect.get(window, "scrollAtUpdateClick")), 0);
});

test("friend favicons fall back to initials when the image fails", async ({ page }) => {
  const icon = friends.icons.Jatan;
  await page.route(icon, (route) => route.fulfill({ status: 404 }));
  await page.goto("/now#friends");
  const tile = page.locator('a[href="https://jatan.space/"]').first();
  await expect(tile.locator("img")).toHaveCount(0);
  await expect(tile.locator("span")).toHaveText("J");
});

test("embedded friend favicons render", async ({ page }) => {
  await page.goto("/now#friends");
  await page.getByRole("button", { name: "view all" }).first().click();
  for (const url of ["https://akhilunnikrishnan.com/", "https://ascelpius.mataroa.blog/"]) {
    const icon = page.locator(`a[href="${url}"] img`).first();
    await expect(icon).toBeVisible();
    await expect.poll(() => icon.evaluate((image) => Reflect.get(image, "naturalWidth"))).toBeGreaterThan(0);
  }
});

test("IndieWeb Club uses its icon for following updates and its community", async ({ page }) => {
  const icon = following.icons["IndieWeb Club Bengaluru"];
  await page.route(icon, (route) => route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"/>' }));
  await page.goto("/now#following");
  await page.getByLabel("Filter following by source").selectOption("IndieWeb Club Bengaluru");
  await expect(page.locator(`article img[src="${icon}"]`).first()).toBeVisible();
  await page.goto("/now#communities");
  await expect(page.locator(`a[href="https://blr.indiewebclub.org/"] img[src="${icon}"]`).first()).toBeVisible();
});
