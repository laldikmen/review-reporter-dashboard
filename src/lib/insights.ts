/**
 * Numbers the pages show that combine more than one field. Every value is
 * computed from the exported JSON; nothing is typed in by hand. Pure
 * functions, so they are easy to test.
 */
import { addDays } from "./format";
import {
  Category,
  type CitedReview,
  type Finding,
  type Meta,
  type Report,
  type ReportCategoryRow,
  type Review,
} from "./schemas";

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

/** Categories that count as problems: all except the alert rule's not_alerted (praise, ...). */
export function problemCategories(meta: Meta): Set<Category> {
  const notProblems = new Set(meta.alert_rule.not_alerted);
  return new Set(
    Category.options.filter((category) => !notProblems.has(category)),
  );
}

export type CategoryTotal = {
  category: Category;
  count: number;
  /** Share of the week's reviews, whole percent. */
  sharePct: number;
  problem: boolean;
};

/** This week's reviews per category (all apps, or one), most first. */
export function categoryTotals(
  report: Report,
  meta: Meta,
  app?: string,
): CategoryTotal[] {
  const problems = problemCategories(meta);
  const counts = new Map<Category, number>();
  for (const row of report.categories) {
    if (app && row.app !== app) continue;
    counts.set(row.category, (counts.get(row.category) ?? 0) + row.this_week);
  }
  const total = [...counts.values()].reduce((sum, n) => sum + n, 0);
  return [...counts]
    .map(([category, count]) => ({
      category,
      count,
      sharePct: total ? Math.round((count / total) * 100) : 0,
      problem: problems.has(category),
    }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
}

/** Reviews this week: total and per app, from the report's category counts. */
export function weekTotals(report: Report): {
  total: number;
  byApp: Map<string, number>;
} {
  const byApp = new Map<string, number>();
  for (const row of report.categories)
    byApp.set(row.app, (byApp.get(row.app) ?? 0) + row.this_week);
  return { total: [...byApp.values()].reduce((sum, n) => sum + n, 0), byApp };
}

/**
 * The reviews from the 7 days before a report. For the newest report they add
 * up to its own totals. Use it only for that one: stores list some reviews
 * late, so an older week can gain reviews after its report was posted.
 */
export function reviewsInReportWeek(
  report: Report,
  reviews: readonly Review[],
): Review[] {
  const end = new Date(report.generated_at).getTime();
  const start = addDays(report.generated_at, -7).getTime();
  return reviews.filter((review) => {
    const time = new Date(review.created_at).getTime();
    return time >= start && time < end;
  });
}

/**
 * The problem category an app's page highlights: the one that grew most this
 * week, or, if none grew, the biggest one. Ties go to the bigger share.
 */
export function focusCategory(
  report: Report,
  meta: Meta,
  app: string,
): ReportCategoryRow | undefined {
  const problems = problemCategories(meta);
  const rows = report.categories.filter(
    (row) => row.app === app && problems.has(row.category) && row.this_week > 0,
  );
  const grew = rows
    .filter((row) => row.change_pts > 0)
    .sort(
      (a, b) =>
        b.change_pts - a.change_pts || b.this_share_pct - a.this_share_pct,
    );
  return grew[0] ?? rows.sort((a, b) => b.this_week - a.this_week)[0];
}

// ---------------------------------------------------------------------------
// Findings and quotes
// ---------------------------------------------------------------------------

export type QuoteEvidence = {
  quote: string;
  /** The cited review the quote was found in (or, if not found, the one at the same position). */
  review: CitedReview | undefined;
  /** True when the quote appears word for word in that review's full text. */
  verified: boolean;
};

/** Collapses runs of spaces and line breaks, which the report may not keep. */
function squash(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Pairs each quote of a finding with the cited review it comes from, by
 * looking for the quote in each cited review's full text. This re-checks the
 * pipeline's "quote found verbatim" rule when the site is built.
 */
export function quoteEvidence(
  finding: Finding,
  reviewsById: Map<string, Review>,
): QuoteEvidence[] {
  return finding.quotes.map((quote, index) => {
    const needle = squash(quote);
    const source = finding.reviews.find((cited) => {
      const full = reviewsById.get(cited.review_id);
      return (
        full !== undefined &&
        squash(`${full.title ?? ""}\n${full.text}`).includes(needle)
      );
    });
    return {
      quote,
      review: source ?? finding.reviews[index] ?? finding.reviews[0],
      verified: source !== undefined,
    };
  });
}

export type AppFindings = {
  app: string;
  findings: { finding: Finding; evidence: QuoteEvidence[] }[];
};

/** Findings grouped by the app their reviews belong to, in report order. */
export function findingsByApp(
  report: Report,
  reviewsById: Map<string, Review>,
): AppFindings[] {
  const groups = new Map<string, AppFindings>();
  for (const finding of report.findings) {
    const app = finding.reviews[0]?.app ?? "other";
    const group = groups.get(app) ?? { app, findings: [] };
    group.findings.push({
      finding,
      evidence: quoteEvidence(finding, reviewsById),
    });
    groups.set(app, group);
  }
  return [...groups.values()];
}

/** What this site re-checked: quotes found word for word, review IDs that exist. */
export function verificationSummary(
  report: Report,
  reviewsById: Map<string, Review>,
) {
  const evidence = report.findings.flatMap((finding) =>
    quoteEvidence(finding, reviewsById),
  );
  const ids = new Set(report.findings.flatMap((finding) => finding.review_ids));
  return {
    quotes: evidence.length,
    quotesFound: evidence.filter((item) => item.verified).length,
    reviewIds: ids.size,
    reviewIdsFound: [...ids].filter((id) => reviewsById.has(id)).length,
  };
}

/**
 * Up to `limit` quotes, taking turns between apps (first finding of each app,
 * then the second, ...), so one app doesn't fill the list.
 */
export function quotesAcrossApps(
  groups: AppFindings[],
  limit: number,
): QuoteEvidence[] {
  const picked: QuoteEvidence[] = [];
  const rounds = Math.max(0, ...groups.map((group) => group.findings.length));
  for (let round = 0; round < rounds; round++) {
    for (const group of groups) {
      const first = group.findings[round]?.evidence[0];
      if (first && picked.length < limit) picked.push(first);
    }
  }
  return picked;
}

export function indexReviews(reviews: readonly Review[]): Map<string, Review> {
  return new Map(reviews.map((review) => [review.review_id, review]));
}
