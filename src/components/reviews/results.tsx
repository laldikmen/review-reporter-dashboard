// Server components for the /reviews results: active filter chips, the
// desktop table, pagination and the "no results" state. All plain links,
// so they work before JavaScript loads.

import { ArrowLeft, ArrowRight, Inbox, X } from "lucide-react";
import Link from "next/link";

import { AppAvatar } from "@/components/layout/logo";
import { Rating, SeverityBadge } from "@/components/ui/badges";
import { ButtonLink } from "@/components/ui/button-link";
import { StateCard } from "@/components/ui/empty-state";
import { ScrollArea } from "@/components/ui/scroll-area";
import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";
import { formatShortDate, formatWeekRange, storeLabel } from "@/lib/format";
import {
  FILTER_KEYS,
  reviewsHref,
  type FilterKey,
  type ReviewFilters,
} from "@/lib/review-filters";
import type { Review } from "@/lib/schemas";

import { ReviewText } from "./review-card";

export type AppInfo = { id: string; name: string; initials: string };

/** Short text for a filter's chip: "bug_crash", "★ 1", "7–13 Dec", "“refund”". */
export function filterLabel(
  key: FilterKey,
  filters: ReviewFilters,
  apps: AppInfo[],
): string {
  switch (key) {
    case "q":
      return `“${filters.q}”`;
    case "app":
      return (
        apps.find((app) => app.id === filters.app)?.name ?? String(filters.app)
      );
    case "rating":
      return `★ ${filters.rating}`;
    case "severity":
      return `${filters.severity} severity`;
    case "week":
      return formatWeekRange(filters.week!);
    default:
      return String(filters[key]);
  }
}

/** Filters minus one, back on page 1. */
export function without(filters: ReviewFilters, key: FilterKey): ReviewFilters {
  return { ...filters, [key]: undefined, page: 1 };
}

export function ActiveFilters({
  filters,
  total,
  apps,
}: {
  filters: ReviewFilters;
  total: number;
  apps: AppInfo[];
}) {
  const active = FILTER_KEYS.filter((key) => filters[key] !== undefined);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="mr-1 text-body font-semibold text-text" aria-live="polite">
        {total.toLocaleString("en-US")} review{total === 1 ? "" : "s"}
      </p>
      {active.length > 0 && (
        <ul aria-label="Active filters" className="flex flex-wrap gap-2">
          {active.map((key) => {
            const label = filterLabel(key, filters, apps);
            return (
              <li key={key}>
                <Link
                  href={reviewsHref(without(filters, key))}
                  scroll={false}
                  className="inline-flex h-9 items-center gap-1.5 rounded-pill border border-accent/50 bg-accent/15 pr-2.5 pl-3.5 text-ui font-semibold text-text hover:bg-accent/25"
                >
                  <span className={key === "category" ? "font-mono" : ""}>
                    {label}
                  </span>
                  <X aria-hidden="true" className="size-3.5" strokeWidth={2} />
                  <span className="sr-only">(remove filter)</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {active.length > 1 && (
        <Link
          href={reviewsHref({ sort: filters.sort })}
          scroll={false}
          className="ml-1 text-body text-accent hover:underline max-lg:hidden"
        >
          Clear all
        </Link>
      )}
    </div>
  );
}

export function ReviewTable({
  items,
  apps,
}: {
  items: Review[];
  apps: AppInfo[];
}) {
  const appInfo = (id: string) => apps.find((app) => app.id === id);
  return (
    <ScrollArea
      label="Reviews table"
      className="rounded-card border border-line bg-card"
    >
      <table className="w-full min-w-[56rem] text-left text-body">
        <caption className="sr-only">Reviews matching the filters</caption>
        <thead className="bg-panel text-ui text-muted">
          <tr>
            <th scope="col" className="px-4 py-3.5 font-medium">
              Review
            </th>
            <th scope="col" className="px-3 py-3.5 font-medium">
              App
            </th>
            <th scope="col" className="px-3 py-3.5 font-medium">
              Store
            </th>
            <th scope="col" className="px-3 py-3.5 font-medium">
              Rating
            </th>
            <th scope="col" className="px-3 py-3.5 font-medium">
              Version
            </th>
            <th scope="col" className="px-3 py-3.5 font-medium">
              Severity
            </th>
            <th scope="col" className="px-4 py-3.5 font-medium">
              Date
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((review) => {
            const app = appInfo(review.app);
            return (
              <tr key={review.review_id} className="border-t border-line">
                <td className="w-[42%] px-4 py-3.5 text-text">
                  <p className="line-clamp-2">
                    <ReviewText review={review} />
                  </p>
                  <p className="mt-1 font-mono text-caption text-muted">
                    {review.category}
                  </p>
                </td>
                <td className="px-3 py-3.5">
                  <span className="flex items-center gap-2.5 whitespace-nowrap text-text">
                    {app && <AppAvatar initials={app.initials} />}
                    {app?.name ?? review.app}
                  </span>
                </td>
                <td className="px-3 py-3.5 whitespace-nowrap text-text">
                  {storeLabel(review.store, true)}
                </td>
                <td className="px-3 py-3.5">
                  <Rating value={review.rating} />
                </td>
                <td className="px-3 py-3.5 font-mono text-ui text-text">
                  {review.app_version ?? <span className="text-muted">–</span>}
                </td>
                <td className="px-3 py-3.5">
                  <SeverityBadge severity={review.severity} />
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap text-muted">
                  <time dateTime={review.created_at}>
                    {formatShortDate(review.created_at)}
                  </time>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </ScrollArea>
  );
}

/** Page numbers to show: first, last, and the current page with neighbours. */
export function pageNumbers(
  current: number,
  count: number,
): (number | "gap")[] {
  const wanted = new Set([1, count, current - 1, current, current + 1]);
  const pages = [...wanted]
    .filter((n) => n >= 1 && n <= count)
    .sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  pages.forEach((page, index) => {
    const previous = pages[index - 1];
    if (previous !== undefined && page - previous > 1) result.push("gap");
    result.push(page);
  });
  return result;
}

export function Pagination({
  filters,
  pageCount,
  total,
  shown,
}: {
  filters: ReviewFilters;
  pageCount: number;
  total: number;
  shown: number;
}) {
  const start = (filters.page - 1) * filters.pageSize + 1;
  const end = start + shown - 1;
  const href = (page: number) => reviewsHref({ ...filters, page });
  const round = "grid size-11 place-items-center rounded-pill border text-body";
  // One set of colors each: two text colors on one element would conflict.
  const idle = `${round} border-line2 text-text hover:bg-card2`;
  return (
    <div className="mt-4 flex items-center justify-between gap-4">
      <p className="text-ui text-muted">
        Showing {start}–{end} of {total.toLocaleString("en-US")}
      </p>
      {pageCount > 1 && (
        <nav aria-label="Pages">
          <ul className="flex items-center gap-2">
            <li>
              {filters.page > 1 ? (
                <Link
                  href={href(filters.page - 1)}
                  aria-label="Previous page"
                  className={idle}
                >
                  <ArrowLeft
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={2}
                  />
                </Link>
              ) : (
                <span aria-hidden="true" className={`${idle} opacity-40`}>
                  <ArrowLeft className="size-4" strokeWidth={2} />
                </span>
              )}
            </li>
            {pageNumbers(filters.page, pageCount).map((page, index) =>
              page === "gap" ? (
                <li
                  key={`gap-${index}`}
                  aria-hidden="true"
                  className="px-1 text-muted"
                >
                  …
                </li>
              ) : (
                <li key={page}>
                  <Link
                    href={href(page)}
                    aria-label={`Page ${page}`}
                    aria-current={page === filters.page ? "page" : undefined}
                    className={
                      page === filters.page
                        ? `${round} border-accent bg-accent font-semibold text-accent-ink`
                        : idle
                    }
                  >
                    {page}
                  </Link>
                </li>
              ),
            )}
            <li>
              {filters.page < pageCount ? (
                <Link
                  href={href(filters.page + 1)}
                  aria-label="Next page"
                  className={idle}
                >
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={2}
                  />
                </Link>
              ) : (
                <span aria-hidden="true" className={`${idle} opacity-40`}>
                  <ArrowRight className="size-4" strokeWidth={2} />
                </span>
              )}
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}

/**
 * "Nobody wrote a 5-star performance review for Duolingo mentioning
 * “refund” in 7–13 Dec."
 */
export function emptySentence(filters: ReviewFilters, apps: AppInfo[]): string {
  const parts = ["Nobody wrote a"];
  if (filters.rating) parts.push(`${filters.rating}-star`);
  if (filters.severity) parts.push(`${filters.severity}-severity`);
  if (filters.category) parts.push(filters.category);
  parts.push("review");
  if (filters.app) parts.push(`for ${filterLabel("app", filters, apps)}`);
  if (filters.q) parts.push(`mentioning “${filters.q}”`);
  if (filters.week) parts.push(`in ${formatWeekRange(filters.week)}`);
  // "an account_access review", "an other review"; "a ux_design review".
  const sentence = parts
    .join(" ")
    .replace(/^Nobody wrote a (?=[aeio])/i, "Nobody wrote an ");
  return `${sentence}.`;
}

export function NoResults({
  filters,
  apps,
  suggestion,
}: {
  filters: ReviewFilters;
  apps: AppInfo[];
  /** The filter whose removal brings back the most reviews, if any. */
  suggestion?: { key: FilterKey; total: number };
}) {
  const names: Record<FilterKey, string> = {
    q: "search text",
    app: "app filter",
    category: "category filter",
    rating: "rating filter",
    severity: "severity filter",
    week: "week filter",
  };
  return (
    <StateCard
      icon={Inbox}
      title="No reviews match these filters"
      actions={
        <>
          {suggestion && (
            <ButtonLink href={reviewsHref(without(filters, suggestion.key))}>
              Remove {names[suggestion.key]}
            </ButtonLink>
          )}
          <ButtonLink
            href={reviewsHref({ sort: filters.sort })}
            variant="primary"
          >
            Clear all filters
          </ButtonLink>
        </>
      }
    >
      {emptySentence(filters, apps)} Try removing a filter or searching another
      week.
    </StateCard>
  );
}

/** Placeholder for the count, chips and results while a search runs. */
export function ResultsSkeleton() {
  return (
    <LoadingRegion label="Loading reviews…" className="mt-5">
      <div className="flex items-center gap-3">
        <Skeleton className="h-6 w-24 rounded-pill" />
        <Skeleton className="h-9 w-28 rounded-pill" />
        <Skeleton className="ml-auto h-11 w-44 rounded-pill max-lg:hidden" />
      </div>
      <div className="mt-4 flex flex-col gap-3 lg:gap-0 lg:overflow-hidden lg:rounded-card lg:border lg:border-line">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton
            key={index}
            className="h-32 rounded-card lg:h-16 lg:rounded-none lg:border-t lg:border-line lg:bg-card"
          />
        ))}
      </div>
    </LoadingRegion>
  );
}
