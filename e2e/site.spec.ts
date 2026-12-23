// The main things a visitor does, in every browser, on phone and desktop.
import { expect, test } from "@playwright/test";

import { apps, countText, firstApp, latestWeek, reviews } from "./data";

const isPhone = () => test.info().project.metadata.size === "phone";

test("the overview shows the latest report", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    isPhone() ? /Your week/ : /Overview/,
  );
  await expect(
    page.getByText(latestWeek.headline).filter({ visible: true }).first(),
  ).toBeVisible();
});

test("a visitor can get from the menu to a report", async ({ page }) => {
  await page.goto("/");
  if (isPhone())
    await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page
    .getByRole("link", { name: /^Reports/ })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page).toHaveURL("/reports");

  await page
    .getByRole("main")
    .getByRole("listitem")
    .filter({ hasText: latestWeek.headline })
    .getByRole("link")
    .click();
  await expect(page).toHaveURL(`/reports/${latestWeek.week}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    latestWeek.headline,
  );
});

test("review filters in the URL are applied", async ({ page }) => {
  const matches = reviews.filter(
    (r) => r.app === firstApp.id && r.category === "bug_crash",
  ).length;
  await page.goto(`/reviews?app=${firstApp.id}&category=bug_crash`);
  await expect(
    page.getByRole("main").getByText(countText(matches), { exact: true }),
  ).toBeVisible();
});

test("typing a search updates the URL and the results", async ({ page }) => {
  await page.goto("/reviews");
  const search = page.getByRole("main").getByRole("searchbox", {
    name: isPhone() ? "Search review text" : "Search text",
  });
  // Type like a person: this also checks that the field keeps focus while
  // the results reload.
  await search.pressSequentially("refund", { delay: 30 });
  await expect(page).toHaveURL(/[?&]q=refund(&|$)/);
  await expect(search).toHaveValue("refund");
  await expect(search).toBeFocused();
  await expect(
    page.getByRole("main").getByText("“refund”").first(),
  ).toBeVisible();
});

test("typing on during a slow search loses no letters", async ({ page }) => {
  await page.goto("/reviews");
  // Every search result takes a second to arrive.
  await page.route(/\/reviews\?.*_rsc=/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  const search = page.getByRole("main").getByRole("searchbox", {
    name: isPhone() ? "Search review text" : "Search text",
  });
  await search.pressSequentially("crash");
  await page.waitForRequest(/q=crash&?.*_rsc=/);
  // Finish the word just before that first result arrives.
  await page.waitForTimeout(850);
  await search.pressSequentially("es", { delay: 60 });
  await expect(page).toHaveURL(/[?&]q=crashes(&|$)/);
  await expect(search).toHaveValue("crashes");
});

test("phones filter in a sheet that keeps keyboard focus", async ({ page }) => {
  test.skip(!isPhone(), "Desktop shows the filters on the page.");
  await page.goto("/reviews");
  await page.getByRole("button", { name: /^Filters/ }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();

  // More presses than there are controls. Safari once let focus out here.
  for (let press = 0; press < 40; press++) {
    await page.keyboard.press("Tab");
    expect(
      await sheet.evaluate((el) => el.contains(document.activeElement)),
      `focus is inside the sheet after ${press + 1} Tab presses`,
    ).toBe(true);
  }

  await sheet.getByRole("button", { name: firstApp.name }).click();
  await sheet
    .getByRole("button", { name: `Show ${countText(firstApp.reviews)}` })
    .click();
  await expect(page).toHaveURL(new RegExp(`app=${firstApp.id}`));
  await expect(sheet).toBeHidden();
});

test("“Load more” adds reviews on phones", async ({ page }) => {
  test.skip(!isPhone(), "Desktop has page numbers.");
  await page.goto("/reviews");
  const cards = page.getByRole("main").getByRole("listitem");
  const before = await cards.filter({ visible: true }).count();
  await page.getByRole("button", { name: /load more/i }).click();
  await expect
    .poll(() => cards.filter({ visible: true }).count())
    .toBeGreaterThan(before);
});

test("the trend chart is drawn and has a table view", async ({ page }) => {
  await page.goto(`/apps/${firstApp.id}`);
  const chart = page.locator("section[aria-labelledby=by-week]");
  await chart.scrollIntoViewIfNeeded();
  await expect(chart.locator("svg.recharts-surface")).toBeVisible();
  await chart.getByRole("button", { name: "Table view" }).click();
  await expect(chart.locator("svg.recharts-surface")).toBeHidden();
  // A table on desktop, stacked rows on phones.
  await expect(
    chart.getByText("bug_crash").filter({ visible: true }).first(),
  ).toBeVisible();
});

test("ready-made pages show their content without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const address of [
    "/",
    "/reports",
    `/reports/${latestWeek.week}`,
    "/apps",
    `/apps/${firstApp.id}`,
  ]) {
    await page.goto(address);
    await expect(
      page.getByRole("heading", { level: 1 }),
      address,
    ).toBeVisible();
  }
  await context.close();
});

test("every app has a page", async ({ page }) => {
  for (const app of apps) {
    await page.goto(`/apps/${app.id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(app.name);
  }
});

test("unknown addresses answer 404 with a helpful page", async ({ page }) => {
  for (const address of [
    "/reports/1999-01-01",
    "/apps/no-such-app",
    "/no-such-page",
  ]) {
    const response = await page.goto(address);
    expect(response?.status(), address).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("a script that arrives late causes no React error", async ({
  context,
}) => {
  test.skip(isPhone(), "the same on every size");
  test.slow();
  // The error only happens in a window of a few milliseconds (see
  // src/app/layout.tsx), so try many delays.
  const delays = Array.from({ length: 32 }, (_, i) => i * 2);
  const errors: string[] = [];
  const tryDelays = async () => {
    for (let late = delays.shift(); late !== undefined; late = delays.shift()) {
      const page = await context.newPage();
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route(/\/static\/chunks\//, async (route) => {
        const isLate = route.request().url().includes("/app/error-");
        await new Promise((resolve) =>
          setTimeout(resolve, 150 + (isLate ? late! : 0)),
        );
        await route.continue();
      });
      await page.goto("/apps");
      await page.waitForTimeout(300);
      await page.close();
    }
  };
  await Promise.all([tryDelays(), tryDelays(), tryDelays()]);
  expect(errors).toEqual([]);
});
