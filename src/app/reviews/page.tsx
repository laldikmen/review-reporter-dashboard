// Rendering: dynamic, server-side (SSR). The page reads its filters from the
// URL (searchParams), so each request is rendered on the server for that
// search. Too many filter combinations exist to build them all ahead of time.
import type { Metadata } from "next";
import { Suspense } from "react";

import { TopBar } from "@/components/layout/top-bar";
import { FilterBar, ResultsSort } from "@/components/reviews/filter-bar";
import { LoadMore } from "@/components/reviews/load-more";
import { ReviewCard } from "@/components/reviews/review-card";
import {
  ActiveFilters,
  type AppInfo,
  filterLabel,
  NoResults,
  Pagination,
  ResultsSkeleton,
  ReviewTable,
  without,
} from "@/components/reviews/results";
import { loadApps, loadReviews } from "@/lib/data";
import { formatCount, formatWeekRange } from "@/lib/format";
import { appInitials } from "@/lib/nav";
import {
  FILTER_KEYS,
  toSearchParams,
  type ReviewFilters,
} from "@/lib/review-filters";
import {
  parseReviewQueryLenient,
  reviewWeeks,
  searchReviews,
} from "@/lib/reviews-query";
import { Category } from "@/lib/schemas";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const [filters, apps] = await Promise.all([
    searchParams.then(parseReviewQueryLenient),
    loadApps(),
  ]);
  const info = apps.map((app) => ({ ...app, initials: appInitials(app.name) }));
  const active = FILTER_KEYS.filter((key) => filters[key] !== undefined);
  const suffix = active.length
    ? `: ${active.map((key) => filterLabel(key, filters, info)).join(", ")}`
    : "";
  return {
    title: `Reviews${suffix}`,
    description:
      "Search and filter classified App Store and Google Play reviews.",
  };
}

export default async function ReviewsPage({ searchParams }: Props) {
  const filters = parseReviewQueryLenient(await searchParams);
  const [reviews, apps] = await Promise.all([loadReviews(), loadApps()]);
  const appList = apps.map((app) => ({
    id: app.id,
    name: app.name,
    initials: appInitials(app.name),
  }));
  const options = {
    apps: appList.map(({ id, name }) => ({ id, name })),
    categories: Category.options,
    weeks: reviewWeeks(reviews).map((week) => ({
      value: week,
      label: formatWeekRange(week),
    })),
  };

  return (
    <>
      <TopBar crumbs={[{ label: "Reviews" }]} />
      <h1 className="text-title font-semibold text-text lg:text-[2.75rem] lg:leading-[3.25rem]">
        Reviews
      </h1>
      <p className="mt-1 mb-5 text-body text-muted max-lg:hidden lg:text-card-title">
        Search {formatCount(reviews.length)} classified reviews. Filters live in
        the URL, so a search can be shared.
      </p>

      <div className="max-lg:mt-4">
        <FilterBar filters={filters} options={options} />
      </div>

      {/* The filter bar stays put while a new search runs; only the results
          show a skeleton. The key makes every search a new boundary. */}
      <Suspense
        key={toSearchParams(filters).toString()}
        fallback={<ResultsSkeleton />}
      >
        <Results filters={filters} apps={appList} />
      </Suspense>
    </>
  );
}

async function Results({
  filters,
  apps: appList,
}: {
  filters: ReviewFilters;
  apps: AppInfo[];
}) {
  const reviews = await loadReviews();
  const result = searchReviews(reviews, filters);
  // A page past the end (e.g. ?page=99) shows the last page instead.
  const page =
    result.items.length === 0 && result.total > 0
      ? searchReviews(reviews, { ...filters, page: result.pageCount })
      : result;
  const shownFilters = { ...filters, page: page.page };

  // With no results, suggest removing the filter that brings back the most.
  const suggestion =
    page.total === 0
      ? FILTER_KEYS.filter((key) => filters[key] !== undefined)
          .map((key) => ({
            key,
            total: searchReviews(reviews, without(filters, key)).total,
          }))
          .filter((option) => option.total > 0)
          .sort((a, b) => b.total - a.total)[0]
      : undefined;

  return (
    <>
      <div className="mt-5 flex items-center justify-between gap-4">
        <ActiveFilters
          filters={shownFilters}
          total={page.total}
          apps={appList}
        />
        <div className="shrink-0 max-lg:hidden">
          <ResultsSort filters={shownFilters} />
        </div>
      </div>

      <div className="mt-4">
        {page.total === 0 ? (
          <NoResults
            filters={shownFilters}
            apps={appList}
            suggestion={suggestion}
          />
        ) : (
          <>
            {/* Desktop: table with page numbers */}
            <div className="max-lg:hidden">
              <ReviewTable items={page.items} apps={appList} />
              <Pagination
                filters={shownFilters}
                pageCount={page.pageCount}
                total={page.total}
                shown={page.items.length}
              />
            </div>

            {/* Phones: cards with "Load more" */}
            <div className="lg:hidden">
              <ul className="flex flex-col gap-3">
                {page.items.map((review) => (
                  <li key={review.review_id}>
                    <ReviewCard
                      review={review}
                      app={
                        appList.find((app) => app.id === review.app) ??
                        appList[0]!
                      }
                    />
                  </li>
                ))}
              </ul>
              {/* key: a new search starts a fresh list */}
              <LoadMore
                key={toSearchParams(shownFilters).toString()}
                filters={shownFilters}
                pageCount={page.pageCount}
                total={page.total}
                shown={(page.page - 1) * page.pageSize + page.items.length}
                apps={appList}
              />
            </div>
          </>
        )}
      </div>
    </>
  );
}
