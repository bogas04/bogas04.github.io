import { expect, test } from "@playwright/test";

test("Finder exit dialog is centered and dismissible by keyboard", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "The Finder window is desktop-only.");
  await page.goto("/slashes/");
  await page.getByRole("button", { name: "Close Finder" }).click();
  const dialog = page.getByRole("dialog", { name: "Are you sure you want to exit?" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  const box = await dialog.boundingBox();
  const viewport = page.viewportSize();
  expect(box && viewport).toBeTruthy();
  expect(Math.abs(box!.x + box!.width / 2 - viewport!.width / 2)).toBeLessThan(2);
  expect(Math.abs(box!.y + box!.height / 2 - viewport!.height / 2)).toBeLessThan(2);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});

test("mobile current-page row jiggles only when motion is allowed", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "This interaction is mobile-only.");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const original = Element.prototype.animate;
    (window as any).__slashJiggles = 0;
    Element.prototype.animate = function (keyframes, options) {
      if (this.matches('a[aria-current="page"]') && Array.isArray(keyframes) && keyframes.some((frame) => String(frame.transform).includes("translateX"))) {
        (window as any).__slashJiggles++;
      }
      return original.call(this, keyframes, options);
    };
  });
  await page.goto("/slashes/");
  const current = page.getByRole("link", { name: /^\/slashes / });
  await current.click();
  await expect.poll(() => page.evaluate(() => (window as any).__slashJiggles)).toBe(1);
  await expect(page).toHaveURL(/\/slashes\/$/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await current.click();
  expect(await page.evaluate(() => (window as any).__slashJiggles)).toBe(1);
});

test("Finder footer stays at the window edge while changing views", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Finder window controls are desktop-only.");
  await page.setViewportSize({ width: 900, height: 772 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const original = Element.prototype.animate;
    (window as any).__finderGapRuns = [];
    Element.prototype.animate = function (keyframes, options) {
      const animation = original.call(this, keyframes, options);
      const footer = this.querySelector(":scope > footer");
      if (footer && this.querySelector('button[aria-label="Close Finder"]') && Array.isArray(keyframes) && keyframes.some((frame) => "height" in frame)) {
        const run: { samples: number[]; finished: boolean } = { samples: [], finished: false };
        (window as any).__finderGapRuns.push(run);
        const sample = () => {
          run.samples.push(this.getBoundingClientRect().bottom - footer.getBoundingClientRect().bottom);
          if (!run.finished) requestAnimationFrame(sample);
        };
        void animation.finished.then(() => { run.finished = true; }, () => { run.finished = true; });
        requestAnimationFrame(sample);
      }
      return animation;
    };
  });
  await page.goto("/slashes/");
  for (const [index, name] of ["List view", "Icon view"].entries()) {
    await page.getByRole("button", { name }).click();
    await expect.poll(() => page.evaluate((i) => (window as any).__finderGapRuns[i]?.finished, index)).toBe(true);
    const samples: number[] = await page.evaluate((i) => (window as any).__finderGapRuns[i].samples, index);
    expect(samples.length).toBeGreaterThan(2);
    expect(Math.max(...samples)).toBeLessThanOrEqual(2);
  }
});

test("Finder animates its height only when motion is allowed", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Finder window controls are desktop-only.");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const original = Element.prototype.animate;
    (window as any).__finderHeightAnimations = 0;
    Element.prototype.animate = function (keyframes, options) {
      if (this.querySelector('button[aria-label="Close Finder"]') && Array.isArray(keyframes) && keyframes.some((frame) => "height" in frame)) {
        (window as any).__finderHeightAnimations++;
      }
      return original.call(this, keyframes, options);
    };
  });
  await page.goto("/slashes/");
  await page.getByRole("button", { name: "List view" }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__finderHeightAnimations)).toBe(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Icon view" }).click();
  await expect(page.getByRole("button", { name: "Icon view" })).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => (window as any).__finderHeightAnimations)).toBe(1);
});

test("gallery navigation avoids smooth scrolling with reduced motion", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const originalWindowScroll = window.scrollTo;
    const originalElementScroll = Element.prototype.scrollTo;
    const originalIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (options) {
      if (typeof options === "object") (window as any).__scrollBehaviors.push(options.behavior);
      return originalIntoView.call(this, options);
    };
    (window as any).__scrollBehaviors = [];
    window.scrollTo = function (...args: any[]) {
      if (typeof args[0] === "object") (window as any).__scrollBehaviors.push(args[0].behavior);
      return originalWindowScroll.apply(this, args as [any, any]);
    } as typeof window.scrollTo;
    Element.prototype.scrollTo = function (...args: any[]) {
      if (typeof args[0] === "object") (window as any).__scrollBehaviors.push(args[0].behavior);
      return originalElementScroll.apply(this, args as [any, any]);
    } as typeof Element.prototype.scrollTo;
  });
  await page.goto("/images/");
  if (testInfo.project.name === "mobile") {
    await page.getByRole("navigation", { name: "Gallery views and albums" }).getByRole("button", { name: "albums" }).click();
  } else {
    await page.locator('section[aria-labelledby^="date-"] h2 button').first().click();
    await page.getByRole("dialog", { name: "Choose a year" }).locator("button").last().click();
  }
  await expect.poll(() => page.evaluate(() => (window as any).__scrollBehaviors.length)).toBeGreaterThan(0);
  expect(await page.evaluate(() => (window as any).__scrollBehaviors)).not.toContain("smooth");
});
