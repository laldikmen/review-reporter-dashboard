/**
 * What a review search looks like, and how it is written in the URL.
 * No Zod and no file access here, so the browser can use it too
 * (validation lives in reviews-query.ts, on the server).
 */
import type { Category, Severity } from "./schemas";

export const SORT_OPTIONS = [
  { value: "severity", label: "Most severe first" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
] as const;
export type ReviewSort = (typeof SORT_OPTIONS)[number]["value"];

export const DEFAULT_SORT: ReviewSort = "severity";
export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 50;

/** A review search. Every field is optional in the URL; these are the parsed values. */
export type ReviewFilters = {
  /** Text to find in the review title or body (any case). */
  q?: string;
  app?: string;
  category?: Category;
  rating?: number;
  severity?: Severity;
  /** Monday of the review week, "2026-12-07". */
  week?: string;
  sort: ReviewSort;
  page: number;
  pageSize: number;
};

/** The filters a person can add or remove (not sort or paging). */
export const FILTER_KEYS = [
  "q",
  "app",
  "category",
  "rating",
  "severity",
  "week",
] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];

/** How many filters are set (the number on the mobile "Filters" button). */
export function countFilters(
  filters: Partial<ReviewFilters>,
  skip: FilterKey[] = [],
): number {
  return FILTER_KEYS.filter(
    (key) => !skip.includes(key) && filters[key] !== undefined,
  ).length;
}

/**
 * Writes filters as URL search params, leaving out defaults so URLs stay
 * short: { category: "bug_crash", page: 1 } -> "category=bug_crash".
 */
export function toSearchParams(
  filters: Partial<ReviewFilters>,
): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  if (filters.sort && filters.sort !== DEFAULT_SORT)
    params.set("sort", filters.sort);
  if (filters.page && filters.page > 1)
    params.set("page", String(filters.page));
  if (filters.pageSize && filters.pageSize !== DEFAULT_PAGE_SIZE) {
    params.set("pageSize", String(filters.pageSize));
  }
  return params;
}

/** "/reviews?category=bug_crash", or "/reviews" with no filters. */
export function reviewsHref(filters: Partial<ReviewFilters>): string {
  const query = toSearchParams(filters).toString();
  return query ? `/reviews?${query}` : "/reviews";
}
