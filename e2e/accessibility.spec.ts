// axe finds accessibility problems a computer can detect: low contrast,
// missing names and labels, wrong roles. It can't judge text on a gradient,
// or whether a page makes sense: that needs a person.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { firstApp, open, PAGES } from "./data";

// By default axe skips the contrast of one-character text, which hid an
// unreadable current page number ("1") on Reviews. (axe's types leave out
// "checks".)
const JUDGE_SHORT_TEXT = {
  checks: { "color-contrast": { options: { ignoreLength: true } } },
} as Parameters<AxeBuilder["options"]>[0];

async function expectNoProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .options(JUDGE_SHORT_TEXT)
    .withTags([
      "wcag2a",
      "wcag2aa",
      "wcag21a",
      "wcag21aa",
      "wcag22aa",
      "best-practice",
    ])
    .analyze();
  // A short list reads better in a failed test than axe's full report.
  expect(
    violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`,
    ),
  ).toEqual([]);
}

// Without animations, so nothing is measured while it fades in.
test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const address of PAGES)
  test(`no problems on ${address}`, async ({ page }) => {
    await open(page, address);
    await expectNoProblems(page);
  });

test("no problems in the open menu and filter sheet", async ({ page }) => {
  test.skip(test.info().project.metadata.size !== "phone", "Phones only.");
  await open(page, "/");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoProblems(page);

  await open(page, "/reviews");
  await page.getByRole("button", { name: /^Filters/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoProblems(page);
});

test("no problems in a chart's table view", async ({ page }) => {
  await open(page, `/apps/${firstApp.id}`);
  await page.getByRole("button", { name: "Table view" }).click();
  await expectNoProblems(page);
});
