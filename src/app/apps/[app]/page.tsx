// Rendering: ISR (incremental static regeneration). Each app page is built
// at build time (generateStaticParams), then Next.js may rebuild it in the
// background at most once a day (revalidate) when someone visits.
// To be honest about it: the data only changes when a new export is
// deployed, and a deploy rebuilds every page anyway. ISR is here so the page
// would keep up on its own if the data later came from a live source.
import { MessageSquare, Star, Tag, Zap } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { VersionCompare } from "@/components/apps/version-compare";
import { ChartPanel, Legend } from "@/components/charts/chart-panel";
import { CHART } from "@/components/charts/chart-theme";
import { TrendLineChart } from "@/components/charts/trend-line-chart";
import { TopBar } from "@/components/layout/top-bar";
import { ButtonLink } from "@/components/ui/button-link";
import { DataTable } from "@/components/ui/data-table";
import { Change } from "@/components/ui/change";
import { KpiCard } from "@/components/ui/kpi";
import { QuoteCard } from "@/components/ui/quote-card";
import {
  loadApps,
  loadMeta,
  loadReleases,
  loadReport,
  loadReviews,
  loadTrends,
  loadWeeks,
} from "@/lib/data";
import {
  formatCount,
  formatShortDate,
  formatWeekRange,
  storeLabel,
} from "@/lib/format";
import { pickTrendSeries, trendRows } from "@/lib/chart-data";
import { focusCategory, problemCategories } from "@/lib/insights";
import type { Category } from "@/lib/schemas";
import { appInitials } from "@/lib/nav";
import { reviewsHref } from "@/lib/review-filters";
import { reviewWeeks, searchReviews } from "@/lib/reviews-query";

type Props = { params: Promise<{ app: string }> };

/** Rebuild at most once a day (in seconds). */
export const revalidate = 86400;

/** Builds /apps/clash-royale, /apps/duolingo and /apps/revolut at build time. */
export async function generateStaticParams() {
  const apps = await loadApps();
  return apps.map((app) => ({ app: app.id }));
}

/** Any other app id is a 404 instead of being rendered on demand. */
export const dynamicParams = false;

/** Weeks with fewer reviews than this get a note: their shares are shaky. */
const SMALL_WEEK = 100;
/** Problem categories shown in the weekly table. */
const WEEKLY_ROWS = 5;

async function findApp(id: string) {
  const apps = await loadApps();
  return apps.find((app) => app.id === id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const app = await findApp((await params).app);
  if (!app) return { title: "App not found" };
  return {
    title: app.name,
    description: `${app.name} reviews: weekly problem categories, version comparison and high-severity reviews.`,
  };
}

export default async function AppPage({ params }: Props) {
  const app = await findApp((await params).app);
  if (!app) notFound();

  const [meta, weeks, trends, releases, reviews] = await Promise.all([
    loadMeta(),
    loadWeeks(),
    loadTrends(app.id),
    loadReleases(app.id),
    loadReviews(),
  ]);
  const latest = weeks[0];
  if (!latest) throw new Error("weeks.json lists no reports");
  const report = await loadReport(latest.week);
  const problems = problemCategories(meta);
  const focus = focusCategory(report, meta, app.id);
  const week = app.last_7_days;

  // Weekly table: the latest week's biggest problem categories, focus first.
  const trendWeeks = trends.weeks.slice(-6);
  const lastWeek = trendWeeks.at(-1);
  const weeklyRows = (lastWeek?.categories ?? [])
    .filter((c) => problems.has(c.category))
    .sort(
      (a, b) =>
        Number(b.category === focus?.category) -
          Number(a.category === focus?.category) || b.share_pct - a.share_pct,
    )
    .slice(0, WEEKLY_ROWS)
    .map((c) => c.category);
  const smallWeeks = trendWeeks.filter((w) => w.reviews < SMALL_WEEK);
  const series = pickTrendSeries(trendWeeks, problems, focus?.category);
  const trendData = trendRows(trendWeeks, [
    ...new Set([...weeklyRows, ...series.map((s) => s.category)]),
  ]);

  // High-severity reviews from the latest review week: the focus category
  // if it has any, otherwise every category.
  const reviewWeek = reviewWeeks(reviews.filter((r) => r.app === app.id))[0];
  const highFilters = {
    app: app.id,
    severity: "high" as const,
    week: reviewWeek,
    sort: "newest" as const,
    page: 1,
    pageSize: 3,
  };
  const inFocus = focus
    ? searchReviews(reviews, { ...highFilters, category: focus.category })
    : undefined;
  const high =
    inFocus && inFocus.total > 0
      ? inFocus
      : searchReviews(reviews, highFilters);
  const highCategory = high === inFocus ? focus?.category : undefined;

  return (
    <>
      <TopBar
        crumbs={[{ label: "Apps", href: "/apps" }, { label: app.name }]}
      />

      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className="grid size-14 shrink-0 place-items-center rounded-quote border border-line2 bg-card2 text-card-title font-semibold text-text lg:size-18 lg:text-section"
          >
            {appInitials(app.name)}
          </span>
          <div className="min-w-0">
            <h1 className="text-title font-semibold text-text lg:text-[2.75rem] lg:leading-[3.25rem]">
              {app.name}
            </h1>
            <p className="text-body text-muted lg:text-card-title">
              {formatCount(app.reviews)} reviews
              {app.stores.map((store) => (
                <span key={store.store}>
                  {" "}
                  · {storeLabel(store.store)} {formatCount(store.reviews)}
                </span>
              ))}
            </p>
          </div>
        </div>
        <ButtonLink
          href={reviewsHref({ app: app.id })}
          variant="primary"
          arrow
          className="lg:ml-auto"
        >
          See reviews
        </ButtonLink>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
        <KpiCard
          label="Reviews this week"
          value={formatCount(week.reviews)}
          icon={MessageSquare}
          color="yellow"
        />
        <KpiCard
          label="Average rating"
          value={week.avg_rating.toFixed(2)}
          icon={Star}
          color="orange"
        />
        <KpiCard
          label="1–2 star reviews"
          value={`${week.low_rating_share_pct}%`}
          icon={Tag}
          color="purple"
        />
        {focus && (
          <KpiCard
            label={`${focus.category} share`}
            value={`${focus.this_share_pct}%`}
            icon={Zap}
            color="blue"
          >
            <p className="mt-1 text-ui text-muted">
              <Change pts={focus.change_pts} problem /> vs last week ·{" "}
              {focus.high_this_week} high
            </p>
          </KpiCard>
        )}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,4fr)_minmax(0,3fr)]">
        {/* Problem categories by week */}
        <ChartPanel
          headingId="by-week"
          heading={
            <>
              <span className="lg:hidden">
                {series[0]
                  ? `${series[0].category} by week`
                  : "Categories by week"}
              </span>
              <span className="max-lg:hidden">Problem categories by week</span>
            </>
          }
          subtitle="Share of the week's reviews"
          legend={
            // Phones draw only the focus line, so no legend is needed there.
            <div className="max-lg:hidden">
              <Legend
                items={[
                  ...(focus
                    ? [
                        {
                          label: focus.category,
                          color: CHART.accent,
                          shape: "line" as const,
                        },
                      ]
                    : []),
                  { label: "others", color: CHART.context, shape: "line" },
                ]}
              />
            </div>
          }
          chart={<TrendLineChart rows={trendData} series={series} />}
          table={
            <DataTable
              caption="Share of each week's reviews, and how many reviews, for the biggest problem categories"
              rows={weeklyRows}
              rowKey={(category) => category}
              columns={[
                {
                  header: "Category",
                  rowHeader: true,
                  className: "font-mono text-ui",
                  cell: (category) =>
                    category === focus?.category ? (
                      <span className="font-semibold text-accent">
                        {category}
                      </span>
                    ) : (
                      category
                    ),
                },
                ...trendData.map((row) => ({
                  header: formatShortDate(row.week),
                  headerNote: `${formatCount(row.reviews)} reviews`,
                  align: "right" as const,
                  cell: (category: Category) => {
                    const value = row.values[category];
                    return value && value.n > 0 ? (
                      <>
                        {value.share}%
                        <span className="text-muted"> · {value.n}</span>
                      </>
                    ) : (
                      <span className="text-muted">0%</span>
                    );
                  },
                })),
              ]}
            />
          }
          note={
            <p>
              Weeks start on Monday.
              {smallWeeks.map((w) => (
                <span key={w.week_start}>
                  {" "}
                  The week of {formatShortDate(w.week_start)} has only{" "}
                  {w.reviews} reviews.
                </span>
              ))}{" "}
              Hover, tap or focus the chart for counts.
            </p>
          }
        />

        {/* Newest vs previous version */}
        <section
          aria-labelledby="versions"
          className="min-w-0 rounded-card border border-line bg-card p-5 lg:p-7"
        >
          <h2
            id="versions"
            className="text-card-title font-semibold text-text lg:text-section"
          >
            Newest vs previous version
          </h2>
          <VersionCompare
            stores={releases.stores}
            problemCategories={[...problems]}
          />
        </section>
      </div>

      {/* Recent high-severity reviews */}
      <section
        aria-labelledby="high-severity"
        className="mt-5 rounded-card border border-line bg-card p-5 lg:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              id="high-severity"
              className="text-card-title font-semibold text-text lg:text-section"
            >
              Recent high-severity reviews
            </h2>
            {reviewWeek && (
              <p className="text-ui text-muted">
                {app.name} · {formatWeekRange(reviewWeek)} · {high.total} high
                severity
                {highCategory ? ` in ${highCategory}` : ""}
              </p>
            )}
          </div>
          {high.total > high.items.length && (
            <ButtonLink
              href={reviewsHref({
                ...highFilters,
                category: highCategory,
                sort: undefined,
                page: undefined,
                pageSize: undefined,
              })}
              size="sm"
              arrow
            >
              See all {high.total}
            </ButtonLink>
          )}
        </div>
        {high.items.length > 0 ? (
          <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {high.items.map((review) => (
              <li key={review.review_id}>
                <QuoteCard
                  evidence={{
                    quote: review.title
                      ? `${review.title}. ${review.text}`
                      : review.text,
                    review,
                  }}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-body text-muted">
            No high-severity reviews in the latest week.
          </p>
        )}
      </section>
    </>
  );
}
