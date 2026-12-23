import { describe, expect, it } from "vitest";

import { loadReviews } from "./data";
import { reviewsHref, toSearchParams } from "./review-filters";
import {
  parseReviewQuery,
  parseReviewQueryLenient,
  reviewWeeks,
  searchReviews,
} from "./reviews-query";

describe("parseReviewQuery", () => {
  it("fills in defaults for an empty URL", () => {
    expect(parseReviewQuery(new URLSearchParams())).toEqual({
      success: true,
      data: { sort: "severity", page: 1, pageSize: 10 },
    });
  });

  it("reads and converts every param", () => {
    const result = parseReviewQuery(
      new URLSearchParams(
        "q=+login+&app=revolut&category=account_access&rating=1&severity=high&week=2026-12-07&sort=newest&page=2&pageSize=5",
      ),
    );
    expect(result).toEqual({
      success: true,
      data: {
        q: "login",
        app: "revolut",
        category: "account_access",
        rating: 1,
        severity: "high",
        week: "2026-12-07",
        sort: "newest",
        page: 2,
        pageSize: 5,
      },
    });
  });

  it("treats empty fields as not set", () => {
    const result = parseReviewQuery({ q: "  ", app: "", rating: "" });
    expect(result).toEqual({
      success: true,
      data: { sort: "severity", page: 1, pageSize: 10 },
    });
  });

  it("names every bad param", () => {
    const result = parseReviewQuery(
      new URLSearchParams("rating=9&category=crashes&page=0"),
    );
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.issues.map((issue) => issue.param)).toEqual([
      "category",
      "rating",
      "page",
    ]);
  });

  it("the lenient version drops bad params and keeps the rest", () => {
    expect(parseReviewQueryLenient({ rating: "9", app: "duolingo" })).toEqual({
      app: "duolingo",
      sort: "severity",
      page: 1,
      pageSize: 10,
    });
  });
});

describe("searchReviews on the real data", async () => {
  const reviews = await loadReviews();
  const base = { sort: "newest", page: 1, pageSize: 10 } as const;

  it("applies every filter together", () => {
    const result = searchReviews(reviews, {
      ...base,
      app: "clash-royale",
      category: "bug_crash",
      rating: 1,
      pageSize: 50,
    });
    expect(result.total).toBeGreaterThan(0);
    for (const review of result.items) {
      expect(review).toMatchObject({
        app: "clash-royale",
        category: "bug_crash",
        rating: 1,
      });
    }
  });

  it("finds text in any case", () => {
    const lower = searchReviews(reviews, { ...base, q: "loading screen" });
    const upper = searchReviews(reviews, { ...base, q: "LOADING SCREEN" });
    expect(lower.total).toBeGreaterThan(0);
    expect(upper.total).toBe(lower.total);
  });

  it("puts high severity first, newest first within a severity", () => {
    const { items } = searchReviews(reviews, {
      ...base,
      sort: "severity",
      pageSize: 50,
    });
    expect(items[0]?.severity).toBe("high");
    const dates = items
      .filter((r) => r.severity === "high")
      .map((r) => r.created_at);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("pages without gaps or repeats", () => {
    const all = searchReviews(reviews, {
      ...base,
      app: "revolut",
      week: "2026-12-07",
      pageSize: 50,
    });
    const page1 = searchReviews(reviews, {
      ...base,
      app: "revolut",
      week: "2026-12-07",
      pageSize: 7,
    });
    const page2 = searchReviews(reviews, {
      ...base,
      app: "revolut",
      week: "2026-12-07",
      pageSize: 7,
      page: 2,
    });
    expect(page1.pageCount).toBe(Math.ceil(all.total / 7));
    expect([...page1.items, ...page2.items]).toEqual(all.items.slice(0, 14));
  });

  it("returns an empty page, not an error, when nothing matches", () => {
    const result = searchReviews(reviews, {
      ...base,
      q: "zzz-no-review-says-this",
    });
    expect(result).toMatchObject({ total: 0, items: [], pageCount: 1 });
  });

  it("lists review weeks newest first", () => {
    const weeks = reviewWeeks(reviews);
    expect(new Set(weeks)).toEqual(new Set(reviews.map((r) => r.week_start)));
    expect(weeks).toEqual([...weeks].sort().reverse());
  });
});

describe("URLs", () => {
  it("leave out defaults", () => {
    expect(
      toSearchParams({ sort: "severity", page: 1, pageSize: 10 }).toString(),
    ).toBe("");
    expect(
      reviewsHref({ category: "bug_crash", page: 2, sort: "newest" }),
    ).toBe("/reviews?category=bug_crash&sort=newest&page=2");
  });
});
