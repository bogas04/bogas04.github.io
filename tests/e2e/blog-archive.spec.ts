import { expect, test } from "@playwright/test";

test("blog controls link to the archive and tags", async ({ page }) => {
  await page.goto("/blog/");
  const navigation = page.getByRole("navigation", { name: "Explore blog" });
  await expect(navigation.getByRole("link", { name: "tags" })).toHaveAttribute("href", /\/blog\/tags\/?$/);
  await navigation.getByRole("link", { name: "archive" }).click();
  await expect(page).toHaveURL(/\/blog\/archive\/?$/);
  const years = page.getByRole("list", { name: "Blog archive years" });
  const labels = await years.getByRole("link").allTextContents();
  expect(labels).toEqual(["2026", "2025", "2023", "2021", "2020", "2019", "2017", "2016"]);
  const rulerYears = page.getByRole("list", { name: "Blog archive timeline years" });
  expect(await rulerYears.getByRole("link").allTextContents()).toEqual([...labels].reverse());
  await expect(rulerYears.getByLabel("2024, no posts")).toBeVisible();
  await expect(years.getByRole("link", { name: "2025" }).locator("..")).toContainText("(1 post)");
  const year2016 = years.getByRole("link", { name: "2016" });
  const year2016Text = await year2016.locator("..").textContent();
  const count = Number(year2016Text?.match(/\((\d+) posts?\)/)?.[1]);
  expect(count).toBeGreaterThan(0);
  await year2016.click();
  await expect(page).toHaveURL(/\/blog\/2016\/?$/);
  await expect(page.getByRole("heading", { name: "Living in Suwon, Korea" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Blog posts" }).locator(":scope > li")).toHaveCount(count);
});

test("the mobile archive ruler can be scrolled with a keyboard", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "The ruler only overflows at narrow widths.");
  await page.goto("/blog/archive/");
  const timeline = page.getByRole("region", { name: "Blog archive timeline, scroll horizontally" });
  expect(await timeline.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  const newest = timeline.getByRole("link", { name: "2026" });
  const visible = await newest.evaluate((element) => {
    const item = element.getBoundingClientRect();
    const container = element.closest('[role="region"]').getBoundingClientRect();
    return item.left >= container.left && item.right <= container.right;
  });
  expect(visible).toBe(true);
  await timeline.focus();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => timeline.evaluate((element) => element.scrollLeft)).toBeLessThan(0);
});
