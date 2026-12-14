import { expect, test } from "@playwright/test";

const isDesktop = (projectName: string) => projectName === "desktop";
const isMobile = (projectName: string) => projectName === "mobile";

test("feeds restores its scroll position after returning from an update", async ({ page }, testInfo) => {
  test.skip(!isMobile(testInfo.project.name), "This checks the mobile feeds layout.");
  await page.goto("/feeds/");
  const update = page.getByRole("heading", { name: "Now / scrapbook" }).locator("..").getByRole("link").first();
  await update.scrollIntoViewIfNeeded();
  const position = await page.evaluate(() => window.scrollY);
  expect(position).toBeGreaterThan(0);
  await update.click();
  await expect(page).toHaveURL(/\/now\//);
  await page.goBack();
  await expect(page).toHaveURL(/\/feeds\/?$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(position, -1);
});

test("feed image previews load as small local assets", async ({ page }) => {
  await page.goto("/feeds/");
  const previews = page.locator('img[src^="/feed-previews/"]');
  await expect(previews).toHaveCount(6);
  for (const image of await previews.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(240);
  }
});

test("homepage presents the essential profile content and navigation", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page).toHaveTitle("bogas04");
  await expect(
    page.getByRole("img", { name: "Portrait of divjot" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "divjot", level: 1 })).toBeVisible();
  await expect(page.getByText("such work", { exact: true })).toBeVisible();
  await expect(page.getByText("many travels", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /blog thoughts & stories/i })).toHaveAttribute(
    "href",
    "/blog/",
  );
});

test("homepage navigation keeps the requested two-two-three-two rows", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Find me online" });
  const rows = [
    ["now", "blog"], ["images", "plays"],
    ["random", "feeds", "slashes"], ["linkedin", "github"],
  ];
  let previousTop = -1;
  for (const row of rows) {
    const boxes = await Promise.all(row.map((name) => nav.getByRole("link", { name: new RegExp(`^${name} `, "i") }).boundingBox()));
    expect(boxes.every(Boolean)).toBe(true);
    const tops = boxes.map((box) => Math.round(box!.y));
    expect(new Set(tops).size).toBe(1);
    expect(tops[0]).toBeGreaterThan(previousTop);
    previousTop = tops[0];
  }
});

test("now navigation returns from friends to scrapbook updates without scrolling", async ({ page }) => {
  await page.goto("/now#friends");
  await expect(page.getByRole("heading", { name: /my friends \(\d+\)/ }).first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

  await page.getByRole("link", { name: "Scrapbook", exact: true }).click();

  await expect(page).toHaveURL(/\/now\/?$/);
  await expect(page.getByRole("tab", { name: "my updates", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("list", { name: "My scrapbook entries" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test("photo library uses year-only date sections", async ({ page }) => {
  await page.goto("/images");

  const dateLabels = await page
    .locator('section[aria-labelledby^="date-"] h2')
    .allTextContents();

  expect(dateLabels.length).toBeGreaterThan(0);
  expect(dateLabels.every((label) => /^(?:\d{4}|undated)$/.test(label.trim()))).toBe(true);
});

test("mobile travel galleries are horizontally scrollable carousels", async ({
  page,
}, testInfo) => {
  test.skip(!isMobile(testInfo.project.name), "This assertion covers the mobile-only gallery.");
  await page.goto("/#travel");

  const gallery = page.locator("#travel .image-gallery").first();
  await expect(gallery).toBeVisible();
  const photos = gallery.getByRole("link", { name: /View photo \d+ from/ });
  expect(await photos.count()).toBeGreaterThan(1);
  await expect(photos.first()).toHaveAttribute("href", /^\/images\//);
  await expect(gallery.locator("..").getByRole("link", { name: /View all photos from/ })).toHaveAttribute("href", /^\/images\/.+\/$/);

  const initialScrollLeft = await gallery.evaluate((element) => element.scrollLeft);
  await gallery.evaluate((element) => {
    element.scrollBy({ left: element.clientWidth, behavior: "instant" });
  });
  await expect
    .poll(() => gallery.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(initialScrollLeft);
});

test("desktop travel thumbnails open a photo card whose controls change photos", async ({
  page,
}, testInfo) => {
  test.skip(!isDesktop(testInfo.project.name), "This assertion covers the desktop-only travel cards.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#travel");

  await page
    .locator("#travel .travel-map")
    .getByRole("button", { name: /^Thailand/ })
    .click();
  const previous = page.getByRole("button", {
    name: "Show previous photo of Thailand",
  });
  const next = page.getByRole("button", { name: "Show next photo of Thailand" });
  const activePhoto = page.getByRole("img", { name: "Thailand, photo 1" });

  await expect(activePhoto).toBeVisible();
  const dialog = page.getByRole("dialog", { name: "Photos from Thailand" });
  await expect(dialog).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("link", { name: "View all" })).toBeFocused();
  const bounds = await dialog.boundingBox();
  const viewport = page.viewportSize();
  expect(bounds && viewport && Math.abs(bounds.y + bounds.height / 2 - viewport.height / 2)).toBeLessThan(2);
  await page.getByRole("button", { name: "Next photo", exact: true }).click();
  await expect(page.getByRole("img", { name: "Thailand, photo 2" })).toBeVisible();
  await previous.focus();
  await previous.press("Enter");
  await expect(page.getByRole("img", { name: "Thailand, photo 1" })).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog).toHaveCount(0);
});

test("work timeline opens the selected role without closing when reading", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Show work from 2020" }).click();
  await expect(page.getByRole("button", { name: "Show work from 2020" })).toHaveAttribute("aria-pressed", "true");
  const carousel = page.getByRole("region", { name: "Work experience" });
  const udaan = carousel.locator("article").filter({ hasText: "udaan, Bengaluru" });
  await udaan.getByRole("button", { name: /Read highlights/ }).click();
  const details = page.locator("#work-experience-udaan");
  await expect(details).toBeVisible();
  await page.locator("#work article").getByText("Management", { exact: true }).click();
  await expect(details).toBeVisible();
  await page.getByRole("button", { name: "Close highlights" }).click();
  await expect(carousel).toBeVisible();
  await expect(page.getByRole("button", { name: "Show work from 2020" })).toHaveAttribute("aria-pressed", "true");
});

test("work cards animate when changing the selected year", async ({ page }) => {
  await page.goto("/#work");
  const carousel = page.getByRole("region", { name: "Work experience" });
  await carousel.evaluate((element) => {
    (window as any).__workTransforms = 0;
    element.addEventListener("transitionrun", (event) => {
      if ((event as TransitionEvent).propertyName === "transform") (window as any).__workTransforms++;
    });
  });
  await page.getByRole("button", { name: "Show work from 2016" }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__workTransforms)).toBeGreaterThan(0);
});

test("closing work highlights keeps the selected card in front", async ({ page }) => {
  await page.goto("/?work=swiggy#work");
  await expect(page.getByRole("button", { name: "Close highlights" })).toBeVisible();
  await page.getByRole("button", { name: "Close highlights" }).click();
  const selected = page.getByRole("region", { name: "Work experience" }).locator("article").filter({ hasText: "Swiggy, Bengaluru" });
  await expect(selected).toBeVisible();
  await expect.poll(() => selected.evaluate((card) => {
    const bounds = card.getBoundingClientRect();
    return card.contains(document.elementFromPoint(bounds.left + bounds.width * 0.2, bounds.top + bounds.height * 0.5));
  })).toBe(true);
});

test("work highlights have shareable URLs and follow browser history", async ({ page }) => {
  await page.goto("/?source=test&work=swiggy#work");
  await expect(page.locator("#work-experience-swiggy-sde3")).toBeVisible();
  await page.reload();
  await expect(page.locator("#work-experience-swiggy-sde3")).toBeVisible();
  await page.getByRole("button", { name: "Close highlights" }).click();
  await expect(page.getByRole("region", { name: "Work experience" })).toBeVisible();
  await expect(page).toHaveURL(/source=test/);
  await expect(page).not.toHaveURL(/work=/);
  await page.goBack();
  await expect(page.locator("#work-experience-swiggy-sde3")).toBeVisible();
  await page.goForward();
  await expect(page.getByRole("region", { name: "Work experience" })).toBeVisible();
});

test("scrolling past work clears its route and preserves travel position on return", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?source=test&work=udaan#work");
  await expect(page.getByRole("button", { name: "Close highlights" })).toBeVisible();
  const before = await page.evaluate(() => {
    const travel = document.getElementById("travel")!;
    window.scrollTo({ top: window.scrollY + travel.getBoundingClientRect().top + 150, behavior: "instant" });
    return travel.getBoundingClientRect().top;
  });
  await expect(page.getByRole("region", { name: "Work experience" })).toBeAttached();
  await expect(page).toHaveURL(/\/?source=test$/);
  await expect.poll(() => page.locator("#travel").evaluate((el) => el.getBoundingClientRect().top)).toBeCloseTo(before, -1);
  const photoLink = page.locator("#travel .image-gallery a").first();
  if (await photoLink.isVisible()) {
    await photoLink.click();
  } else {
    await page.locator("#travel .travel-map").getByRole("button").first().click();
    await page.getByRole("link", { name: "View all" }).click();
  }
  await expect(page).toHaveURL(/\/images\//);
  await page.goBack();
  await expect(page).toHaveURL(/\/?source=test$/);
  await expect.poll(() => page.locator("#travel").evaluate((el) => el.getBoundingClientRect().top)).toBeLessThan(500);
});

test("work duration stays readable and the website link does not stretch", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?work=udaan#work");
  const card = page.locator("#work article").filter({ hasText: "udaan, Bengaluru" });
  const dates = card.getByText(/April 2020 - November 2026/);
  await expect(dates).toContainText("(6y 7m)");
  if (testInfo.project.name === "mobile") {
    const dateBox = await dates.boundingBox();
    const websiteBox = await card.getByRole("link", { name: /Visit udaan.*website/i }).boundingBox();
    expect(dateBox && websiteBox).toBeTruthy();
    expect(websiteBox!.height).toBeLessThan(dateBox!.height);
  }
});

test("stats redirects to the GoatCounter dashboard", async ({ page }) => {
  await page.route("https://bogas04.goatcounter.com/**", (route) => route.fulfill({ status: 200, body: "GoatCounter dashboard" }));
  await page.goto("/stats/");
  await expect(page).toHaveURL("https://bogas04.goatcounter.com/");
  await expect(page.getByText("GoatCounter dashboard")).toBeVisible();
});

test("home shows both notebooks and every talk without switching views", async ({page}) => {
  await page.goto("/");
  const memories = page.locator("#education blockquote:visible");
  await expect(memories).toHaveCount(2);
  await expect(memories.first()).toContainText("NSITUlator");
  await expect(memories.last()).toContainText("Shalini");
  await expect(page.locator("#talks article:visible")).toHaveCount(7);
  await expect(page.locator("#social a[href='/now/']")).toBeVisible();
  const social = page.locator("#social");
  await expect(social.getByRole("heading", { name: "@bogas04" })).toBeVisible();
  await expect(social).not.toContainText("https://bogas04.fyi/");
  await expect(social.getByRole("button")).toHaveCount(0);
  expect(await social.innerText()).not.toMatch(/[A-Z]/);
});

test("Finder opens the blue selection without first tabbing into the grid", async ({ page }, testInfo) => {
  test.skip(isMobile(testInfo.project.name), "Desktop Finder only");
  await page.goto("/slashes/");
  await expect(page.getByRole("list", { name: "Folders" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/now\/?$/);
});

test("Finder arrow keys select folders in the visible layout", async ({page}, testInfo) => {
  test.skip(isMobile(testInfo.project.name), "Desktop Finder only");
  await page.goto("/slashes/");
  const folders = page.getByRole("list",{name:"Folders"}).locator("a");
  await expect(folders.first()).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(folders.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(folders.nth(5)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByRole("dialog",{name:"Quick Look"})).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"List view"}).click();

  await page.keyboard.press("ArrowUp");
  await expect(folders.nth(4)).toBeFocused();
});

test("scrapbook keeps paging and permalinks without reactions", async ({page}) => {
  await page.goto("/now/");
  const first = page.getByRole("link", {name:"permalink"}).first();
  const href = await first.getAttribute("href");
  await page.getByRole("button", {name:"Next scrap"}).click();
  await expect(first).not.toHaveAttribute("href",href!);
  await expect(page.getByRole("button",{name:/😊|😍|😋/})).toHaveCount(0);
});

test("work sorts overlapping jobs by start and distinguishes 2013 from 2014", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/#work");
  const cards = page.locator("[data-work-card]");
  await expect(cards.first()).toContainText("Refiral");
  await expect(cards.nth(1)).toContainText("Frrole");
  for (const [year,index] of [[2013,0],[2014,1],[2013,0]]) {
    const button = page.getByRole("button",{name:`Show work from ${year}`});
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed","true");
    await expect(cards.nth(index).locator("article")).toHaveCSS("transform","none");
  }
});

test("mobile travel cards show all visit years", async ({page, isMobile}) => {
  test.skip(!isMobile, "Mobile travel cards are only shown on phones");
  await page.goto("/#travel");
  for (const destination of ["Taiwan", "Thailand"]) {
    const card = page.locator("#travel h3").filter({ hasText: destination }).locator("../..");
    await expect(card).toContainText("2024, 2025");
  }
});

test("vertical wheel input over Work scrolls the page only", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/#work");
  const deck = page.getByRole("region", {name:"Work experience"});
  await deck.hover();
  const start = await page.evaluate(()=>window.scrollY);
  await page.mouse.wheel(0,120);
  await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeGreaterThan(start);
  expect(await deck.evaluate(el=>el.scrollTop)).toBe(0);
});
