// Checks the derived numbers against the real export, so a page can't show
// a total that disagrees with the report it came from.
import { describe, expect, it } from "vitest";

import { loadMeta, loadReport, loadReviews, loadWeeks } from "./data";
import {
  categoryTotals,
  findingsByApp,
  focusCategory,
  indexReviews,
  problemCategories,
  quoteEvidence,
  quotesAcrossApps,
  reviewsInReportWeek,
  verificationSummary,
  weekTotals,
} from "./insights";
import type { Finding, Review } from "./schemas";

const [meta, weeks, reviews] = await Promise.all([
  loadMeta(),
  loadWeeks(),
  loadReviews(),
]);
const report = await loadReport("2026-12-14");
const byId = indexReviews(reviews);

describe("week totals", () => {
  it("add up the report's counts", () => {
    const { total, byApp } = weekTotals(report);
    expect(total).toBe(769);
    expect(Object.fromEntries(byApp)).toEqual({
      "clash-royale": 296,
      duolingo: 300,
      revolut: 173,
    });
  });

  it("agree with the reviews file for the newest report", async () => {
    // The Overview shows both together. For older reports they can differ:
    // stores list some reviews days late, after the report was posted.
    const newest = await loadReport(weeks[0]!.week);
    expect(reviewsInReportWeek(newest, reviews)).toHaveLength(
      weekTotals(newest).total,
    );
  });

  it("rank categories and mark problems", () => {
    const totals = categoryTotals(report, meta);
    expect(totals[0]).toMatchObject({
      category: "praise",
      count: 453,
      problem: false,
    });
    expect(totals.find((t) => t.problem)).toMatchObject({
      category: "monetization",
      count: 70,
      sharePct: 9,
    });
    expect(totals.reduce((sum, t) => sum + t.count, 0)).toBe(769);
  });

  it("treat the alert rule's not_alerted categories as non-problems", () => {
    const problems = problemCategories(meta);
    for (const category of meta.alert_rule.not_alerted)
      expect(problems.has(category)).toBe(false);
    expect(problems.has("bug_crash")).toBe(true);
  });
});

describe("focusCategory", () => {
  it("picks the problem that grew most", () => {
    expect(focusCategory(report, meta, "revolut")).toMatchObject({
      category: "account_access",
      change_pts: 5,
    });
  });

  it("falls back to the biggest problem when none grew", () => {
    // No Duolingo problem category grew in the 14 Dec report.
    expect(focusCategory(report, meta, "duolingo")).toMatchObject({
      category: "core_experience",
    });
  });
});

describe("quotes", () => {
  it("are all found word for word in every report", async () => {
    for (const { week } of weeks) {
      const summary = verificationSummary(await loadReport(week), byId);
      expect(summary.quotesFound, week).toBe(summary.quotes);
      expect(summary.reviewIdsFound, week).toBe(summary.reviewIds);
    }
  });

  it("are matched to the review that contains them, not by position", () => {
    const review = (id: string, text: string) =>
      ({ review_id: id, title: null, text }) as unknown as Review;
    const reviews = new Map([
      ["a", review("a", "The app is fine.")],
      ["b", review("b", "It crashes   on launch every time.")],
    ]);
    const finding = {
      quotes: ["crashes on launch", "not in any review"],
      reviews: [{ review_id: "a" }, { review_id: "b" }],
    } as unknown as Finding;
    const [found, missing] = quoteEvidence(finding, reviews);
    expect(found).toMatchObject({ verified: true, review: { review_id: "b" } });
    expect(missing).toMatchObject({
      verified: false,
      review: { review_id: "b" },
    });
  });

  it("take turns between apps", () => {
    const picked = quotesAcrossApps(findingsByApp(report, byId), 4);
    expect(picked.map((item) => item.review?.app)).toEqual([
      "clash-royale",
      "revolut",
      "duolingo",
      "clash-royale",
    ]);
  });
});
