import { describe, expect, it } from "vitest";

import { loadMeta, loadTrends } from "./data";
import {
  niceMax,
  pickTrendSeries,
  spreadLabels,
  trendRows,
} from "./chart-data";
import { problemCategories } from "./insights";
import type { Category, Trends } from "./schemas";

// A fixed week, so a new export can't change what these tests expect.
const cell = (category: Category, n: number) => ({
  category,
  n,
  share_pct: n,
  high: 0,
});
const weeks: Trends["weeks"] = [
  { week_start: "2026-11-30", reviews: 100, categories: [cell("ads", 100)] },
  {
    week_start: "2026-12-07",
    reviews: 100,
    categories: [
      cell("praise", 45),
      cell("monetization", 20),
      cell("core_experience", 15),
      cell("bug_crash", 10),
      cell("performance", 10),
    ],
  },
];

describe("pickTrendSeries", () => {
  it("puts the focus first, then the biggest other problem categories", async () => {
    const series = pickTrendSeries(
      weeks,
      problemCategories(await loadMeta()),
      "bug_crash",
    );
    expect(series).toEqual([
      { category: "bug_crash", focus: true },
      { category: "monetization", focus: false },
      { category: "core_experience", focus: false },
    ]);
  });

  it("never picks praise, feature_request or other", async () => {
    const [meta, trends] = await Promise.all([
      loadMeta(),
      loadTrends("revolut"),
    ]);
    const picked = pickTrendSeries(
      trends.weeks,
      problemCategories(meta),
      undefined,
      9,
    );
    expect(picked.map((s) => s.category)).not.toContain("praise");
    expect(picked.every((s) => !s.focus)).toBe(true);
  });
});

describe("trendRows", () => {
  it("fills weeks where a category is missing with 0%", () => {
    const rows = trendRows(weeks, ["bug_crash", "ads"]);
    expect(rows.at(-1)).toMatchObject({
      week: "2026-12-07",
      reviews: 100,
      values: { bug_crash: { share: 10, n: 10 }, ads: { share: 0, n: 0 } },
    });
  });
});

describe("niceMax", () => {
  it("rounds up to the next step", () => {
    expect(niceMax([21, 3])).toBe(25);
    expect(niceMax([25])).toBe(25);
    expect(niceMax([])).toBe(5);
  });
});

describe("spreadLabels", () => {
  it("leaves labels that already fit alone", () => {
    expect(spreadLabels([10, 50, 90], 16, 0, 100)).toEqual([10, 50, 90]);
  });

  it("spreads labels that sit on top of each other, around where they were", () => {
    // Three lines ending at the same value (Duolingo: 3%, 3%, 3%).
    const ys = spreadLabels([200, 200, 200], 16, 0, 220);
    const sorted = [...ys].sort((a, b) => a - b);
    expect(sorted[1]! - sorted[0]!).toBeGreaterThanOrEqual(16);
    expect(sorted[2]! - sorted[1]!).toBeGreaterThanOrEqual(16);
    expect(Math.max(...ys)).toBeLessThanOrEqual(220);
  });

  it("pulls the stack up when it would run past the bottom", () => {
    expect(spreadLabels([95, 100], 16, 0, 100)).toEqual([84, 100]);
  });
});
