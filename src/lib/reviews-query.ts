/**
 * Validates a review search from the URL and runs it over the reviews.
 * Shared by the /reviews page (server-rendered) and GET /api/reviews, so
 * both always return the same results for the same URL.
 */
import { z } from "zod";

import { formatPath } from "./data";
import {
  DEFAULT_PAGE_SIZE,
  DEFAULT_SORT,
  MAX_PAGE_SIZE,
  SORT_OPTIONS,
  type ReviewFilters,
} from "./review-filters";
import { AppId, Category, IsoDate, Severity, type Review } from "./schemas";

/** An empty form field ("?app=") counts as not set. */
function optional<T extends z.ZodType>(schema: T) {
  return z.preprocess(
    (value) => (value === "" ? undefined : value),
    schema.optional(),
  );
}

const SORT_VALUES = SORT_OPTIONS.map((option) => option.value) as [
  ReviewFilters["sort"],
  ...ReviewFilters["sort"][],
];

export const ReviewQuerySchema = z.object({
  q: optional(
    z
      .string()
      .trim()
      .max(200)
      .transform((text) => text || undefined),
  ),
  app: optional(AppId),
  category: optional(Category),
  // URL values are strings, so numbers are converted ("coerced") first.
  rating: optional(z.coerce.number().int().min(1).max(5)),
  severity: optional(Severity),
  week: optional(IsoDate),
  sort: optional(z.enum(SORT_VALUES)).transform((sort) => sort ?? DEFAULT_SORT),
  page: optional(z.coerce.number().int().min(1).max(100_000)).transform(
    (page) => page ?? 1,
  ),
  pageSize: optional(
    z.coerce.number().int().min(1).max(MAX_PAGE_SIZE),
  ).transform((size) => size ?? DEFAULT_PAGE_SIZE),
});

/** URL params as Next.js gives them to a page, or a URLSearchParams. */
export type RawParams =
  URLSearchParams | Record<string, string | string[] | undefined>;

/** Keeps the first value of each param (?app=a&app=b -> "a"). */
function toRecord(params: RawParams): Record<string, string> {
  const entries =
    params instanceof URLSearchParams
      ? [...params.keys()].map((key) => [key, params.get(key)] as const)
      : Object.entries(params).map(
          ([key, value]) =>
            [key, Array.isArray(value) ? value[0] : value] as const,
        );
  return Object.fromEntries(
    entries.filter((entry): entry is [string, string] => entry[1] != null),
  );
}

export type QueryIssue = { param: string; message: string };

/** Strict parse for the API: any bad param is an error the caller sees (HTTP 400). */
export function parseReviewQuery(
  params: RawParams,
):
  | { success: true; data: ReviewFilters }
  | { success: false; issues: QueryIssue[] } {
  const result = ReviewQuerySchema.safeParse(toRecord(params));
  if (result.success) return { success: true, data: result.data };
  return {
    success: false,
    issues: result.error.issues.map((issue) => ({
      param: formatPath(issue.path),
      message: issue.message,
    })),
  };
}

/**
 * Forgiving parse for the page: a bad param (say ?rating=9 in a hand-edited
 * URL) is ignored instead of breaking the page.
 */
export function parseReviewQueryLenient(params: RawParams): ReviewFilters {
  const record = toRecord(params);
  const result = ReviewQuerySchema.safeParse(record);
  if (result.success) return result.data;
  const badKeys = new Set(
    result.error.issues.map((issue) => String(issue.path[0])),
  );
  const cleaned = Object.fromEntries(
    Object.entries(record).filter(([key]) => !badKeys.has(key)),
  );
  return ReviewQuerySchema.parse(cleaned);
}

export type ReviewPage = {
  items: Review[];
  /** Reviews matching the filters, on all pages. */
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

const SEVERITY_RANK = { high: 0, medium: 1, low: 2 } as const;

function byNewest(a: Review, b: Review) {
  return Date.parse(b.created_at) - Date.parse(a.created_at);
}

/** Filters, sorts and pages the reviews. Pure: same input, same output. */
export function searchReviews(
  reviews: readonly Review[],
  filters: ReviewFilters,
): ReviewPage {
  const text = filters.q?.toLowerCase();
  const matches = reviews.filter(
    (review) =>
      (!filters.app || review.app === filters.app) &&
      (!filters.category || review.category === filters.category) &&
      (!filters.rating || review.rating === filters.rating) &&
      (!filters.severity || review.severity === filters.severity) &&
      (!filters.week || review.week_start === filters.week) &&
      (!text ||
        `${review.title ?? ""}\n${review.text}`.toLowerCase().includes(text)),
  );

  const sorted = [...matches].sort((a, b) => {
    if (filters.sort === "oldest") return -byNewest(a, b);
    if (filters.sort === "severity") {
      const bySeverity = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
      if (bySeverity !== 0) return bySeverity;
    }
    return byNewest(a, b);
  });

  const start = (filters.page - 1) * filters.pageSize;
  return {
    items: sorted.slice(start, start + filters.pageSize),
    total: matches.length,
    page: filters.page,
    pageSize: filters.pageSize,
    pageCount: Math.max(1, Math.ceil(matches.length / filters.pageSize)),
  };
}

/** Review weeks that have reviews, newest first ("2026-12-07", ...). */
export function reviewWeeks(reviews: readonly Review[]): string[] {
  return [...new Set(reviews.map((review) => review.week_start))]
    .sort()
    .reverse();
}
