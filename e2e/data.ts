// What the tests expect, read from the same files as the site. Nothing here
// is written by hand, so the tests still pass after next week's export.
import { readFileSync } from "node:fs";
import path from "node:path";

import { expect, type Page } from "@playwright/test";

function read<T>(file: string): T {
  return JSON.parse(
    readFileSync(path.join(process.cwd(), "data", file), "utf8"),
  ) as T;
}

export const weeks = read<{ week: string; headline: string }[]>("weeks.json");
export const apps =
  read<{ id: string; name: string; reviews: number }[]>("apps.json");
export const reviews =
  read<{ app: string; category: string; text: string }[]>("reviews.json");

export const latestWeek = weeks[0]!;
export const firstApp = apps[0]!;

/** One address per kind of page. */
export const PAGES = [
  "/",
  "/reports",
  `/reports/${latestWeek.week}`,
  "/apps",
  `/apps/${firstApp.id}`,
  "/reviews",
  "/reviews?q=no-review-says-this",
  "/no-such-page",
];

export function countText(count: number) {
  return `${count.toLocaleString("en-US")} review${count === 1 ? "" : "s"}`;
}

/**
 * Opens a page and waits for its real content. Reviews first shows gray
 * loading boxes; checking those instead of the results would always pass.
 */
export async function open(page: Page, address: string) {
  await page.goto(address);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(/^Loading/)).toHaveCount(0);
}
