// Things that broke at in-between window sizes, which the phone and desktop
// sizes of the other tests don't show.
import { expect, test } from "@playwright/test";

import { open, PAGES } from "./data";

const WIDTHS = [320, 390, 768, 1024, 1280, 1440];

// The widths are set here, so one run per browser is enough.
test.beforeEach(() => {
  test.skip(test.info().project.metadata.size !== "desktop", "Runs once.");
});

for (const address of PAGES)
  test(`${address} never scrolls sideways`, async ({ page }) => {
    await open(page, address);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await expect
        .poll(
          () =>
            page.evaluate(
              () =>
                document.documentElement.scrollWidth -
                document.documentElement.clientWidth,
            ),
          { message: `extra width at ${width} px` },
        )
        .toBe(0);
    }
  });

test("big numbers on the overview stay on one line", async ({ page }) => {
  await open(page, "/");
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const broken = await page
      .locator("section[aria-label] > h2 + p, section[aria-label] > a + p")
      .evaluateAll((values) =>
        values
          .filter((value) => {
            const text = document.createRange();
            text.selectNodeContents(value.querySelector("span") ?? value);
            return text.getClientRects().length > 1;
          })
          .map((value) => value.textContent),
      );
    expect(broken, `values broken over two lines at ${width} px`).toEqual([]);
  }
});
