// Pure helpers for the charts: no React, no fs, so they are easy to test
// and safe to import from client components.

import type { Category, Trends } from "./schemas";

type TrendWeek = Trends["weeks"][number];

/** One week of the trend chart. `values[category]` is that category's share and count. */
export type TrendRow = {
  week: string;
  reviews: number;
  values: Partial<Record<Category, { share: number; n: number }>>;
};

export type TrendSeries = { category: Category; focus: boolean };

/**
 * Lines for the weekly chart: the focus category first, then the other
 * problem categories that are biggest in the latest week. Few lines on
 * purpose: one story in violet, a little gray context, the rest in the table.
 */
export function pickTrendSeries(
  weeks: TrendWeek[],
  problems: Set<Category>,
  focus: Category | undefined,
  others = 2,
): TrendSeries[] {
  const latest = weeks.at(-1)?.categories ?? [];
  const context = latest
    .filter((c) => problems.has(c.category) && c.category !== focus)
    .sort(
      (a, b) =>
        b.share_pct - a.share_pct || a.category.localeCompare(b.category),
    )
    .slice(0, others)
    .map((c) => ({ category: c.category, focus: false }));
  return focus ? [{ category: focus, focus: true }, ...context] : context;
}

/** Turns trend weeks into chart rows. A category missing from a week counts as 0%. */
export function trendRows(
  weeks: TrendWeek[],
  categories: Category[],
): TrendRow[] {
  return weeks.map((week) => ({
    week: week.week_start,
    reviews: week.reviews,
    values: Object.fromEntries(
      categories.map((category) => {
        const cell = week.categories.find((c) => c.category === category);
        return [category, { share: cell?.share_pct ?? 0, n: cell?.n ?? 0 }];
      }),
    ),
  }));
}

/** Top of the y axis: the biggest value rounded up to a multiple of `step`. */
export function niceMax(values: number[], step = 5): number {
  return Math.max(step, Math.ceil(Math.max(0, ...values) / step) * step);
}

/**
 * Moves end labels apart so none overlap, keeping each as close as possible
 * to its line. Labels are pushed down in order, then the stack is pulled up
 * if it runs past the bottom. Returns the new y for each input, same order.
 */
export function spreadLabels(
  ys: number[],
  gap: number,
  top: number,
  bottom: number,
): number[] {
  const order = ys.map((y, index) => ({ y, index })).sort((a, b) => a.y - b.y);
  const placed = order.map((item) => item.y);
  for (let i = 0; i < placed.length; i++) {
    const floor = i === 0 ? top : placed[i - 1]! + gap;
    placed[i] = Math.max(placed[i]!, floor);
  }
  for (let i = placed.length - 1; i >= 0; i--) {
    const ceiling = i === placed.length - 1 ? bottom : placed[i + 1]! - gap;
    placed[i] = Math.min(placed[i]!, ceiling);
  }
  const result = new Array<number>(ys.length);
  order.forEach((item, i) => (result[item.index] = placed[i]!));
  return result;
}
