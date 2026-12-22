// Rendering: static (SSG). The same for every visitor and it only changes
// when a new weekly export is deployed, so it is built once at build time.
import {
  ChevronRight,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Zap,
} from "lucide-react";
import Link from "next/link";

import { AppAvatar } from "@/components/layout/logo";
import { TopBar } from "@/components/layout/top-bar";
import { CategoryBarChart } from "@/components/charts/category-bar-chart";
import { ChartPanel, Legend } from "@/components/charts/chart-panel";
import { CHART } from "@/components/charts/chart-theme";
import { WeekMenu } from "@/components/overview/week-menu";
import { AlertBanner } from "@/components/ui/alert-banner";
import { DataTable } from "@/components/ui/data-table";
import {
  CategoryChip,
  Rating,
  SeverityBadge,
  VerifiedBadge,
} from "@/components/ui/badges";
import { ButtonLink } from "@/components/ui/button-link";
import { Change } from "@/components/ui/change";
import { KpiTile } from "@/components/ui/kpi";
import {
  loadApps,
  loadMeta,
  loadReport,
  loadReviews,
  loadWeeks,
} from "@/lib/data";
import {
  formatCount,
  formatDate,
  formatShortDate,
  storeLabel,
} from "@/lib/format";
import {
  categoryTotals,
  findingsByApp,
  focusCategory,
  indexReviews,
  quotesAcrossApps,
  reviewsInReportWeek,
  weekTotals,
} from "@/lib/insights";
import { appInitials } from "@/lib/nav";
import { reviewsHref } from "@/lib/review-filters";

// Colors of the three app segments in the "Reviews this week" tile (Figma).
const SEGMENT_COLORS = ["bg-accent-ink", "bg-[#57534e]", "bg-[#a8a29e]"];

export default async function OverviewPage() {
  const [meta, apps, weeks, reviews] = await Promise.all([
    loadMeta(),
    loadApps(),
    loadWeeks(),
    loadReviews(),
  ]);
  const latest = weeks[0];
  if (!latest) throw new Error("weeks.json lists no reports");
  const report = await loadReport(latest.week);

  const appName = (id: string) => apps.find((app) => app.id === id)?.name ?? id;
  const { total, byApp } = weekTotals(report);
  const totals = categoryTotals(report, meta);
  const topProblem = totals.find((t) => t.problem);
  const weekReviews = reviewsInReportWeek(report, reviews);
  const lowRated = weekReviews.filter((review) => review.rating <= 2).length;
  const stores = [...new Set(weekReviews.map((review) => review.store))];
  const worstApps = [...apps]
    .sort(
      (a, b) =>
        b.last_7_days.low_rating_share_pct - a.last_7_days.low_rating_share_pct,
    )
    .slice(0, 2);
  const kept = report.claims_kept;
  const claims = report.claims_kept + report.claims_dropped;
  const reviewsById = indexReviews(reviews);
  const findingGroups = findingsByApp(report, reviewsById);
  const quotes = quotesAcrossApps(findingGroups, 4);
  // One line per app for the report card: the problem that grew most, or, if
  // none grew, the app's first finding as the report wrote it.
  const highlights = findingGroups.map(({ app, findings }) => {
    const row = focusCategory(report, meta, app);
    return {
      app,
      row: row && row.change_pts > 0 ? row : undefined,
      statement: findings[0]?.finding.statement,
    };
  });

  return (
    <>
      <TopBar crumbs={[{ label: "Overview" }]}>
        <WeekMenu weeks={weeks} current={latest.week} />
      </TopBar>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Header */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-title font-semibold text-text lg:text-[2.75rem] lg:leading-[3.25rem]">
                <span className="lg:hidden">Your week</span>
                <span className="max-lg:hidden">Overview</span>
              </h1>
              <p className="mt-1 text-body text-muted lg:text-card-title">
                Week ending {formatDate(report.generated_at)} · {apps.length}{" "}
                apps
                <span className="max-lg:hidden">
                  {" "}
                  · {total} reviews classified
                </span>
              </p>
            </div>
            <div className="flex gap-3 max-lg:hidden">
              <ButtonLink href="/reports">All reports</ButtonLink>
              <ButtonLink
                href={`/reports/${report.week}`}
                variant="primary"
                arrow
              >
                Read latest report
              </ButtonLink>
            </div>
          </div>

          {report.alerts.map((alert) => (
            <AlertBanner
              key={`${alert.app}-${alert.store}-${alert.category}`}
              alert={alert}
              appName={appName(alert.app)}
            />
          ))}

          {/* KPI tiles: 2 columns on mobile, 7+5 / 4+4+4 on desktop */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-12 lg:gap-6">
            <KpiTile
              color="yellow"
              label="Reviews this week"
              shortLabel="Reviews"
              value={total}
              icon={MessageSquare}
              href="/reviews"
              linkLabel="Browse reviews"
              className="lg:col-span-7"
            >
              <p className="mt-1 text-body">
                {stores.length === 1
                  ? `${storeLabel(stores[0]!)} only`
                  : `From ${stores.length} stores`}
                <span className="max-lg:hidden"> this week</span>
              </p>
              <div className="mt-auto hidden pt-6 lg:block">
                <div aria-hidden="true" className="flex h-2.5 gap-1">
                  {apps.map((app, index) => (
                    <span
                      key={app.id}
                      className={`rounded-pill ${SEGMENT_COLORS[index % SEGMENT_COLORS.length]}`}
                      style={{ flexGrow: byApp.get(app.id) ?? 0 }}
                    />
                  ))}
                </div>
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-body">
                  {apps.map((app, index) => (
                    <li key={app.id} className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`size-2.5 rounded-pill ${SEGMENT_COLORS[index % SEGMENT_COLORS.length]}`}
                      />
                      {app.name}{" "}
                      <strong className="font-semibold">
                        {byApp.get(app.id) ?? 0}
                      </strong>
                    </li>
                  ))}
                </ul>
              </div>
            </KpiTile>

            <KpiTile
              color="orange"
              label="1–2 star reviews"
              shortLabel="1–2 star"
              value={`${total ? Math.round((lowRated / total) * 100) : 0}%`}
              icon={Star}
              href={reviewsHref({ rating: 1 })}
              linkLabel="See 1-star reviews"
              className="lg:col-span-5"
            >
              <p className="mt-1 text-body">
                {lowRated} of {total}
                <span className="max-lg:hidden"> reviews</span>
              </p>
              <p className="mt-auto hidden pt-6 text-body font-semibold lg:block">
                {worstApps
                  .map(
                    (app) =>
                      `${app.name} ${app.last_7_days.low_rating_share_pct}%`,
                  )
                  .join(" · ")}
              </p>
            </KpiTile>

            {/* Second row: 7:6:6 widths as in Figma. "contents" lets these
                tiles join the 2-column phone grid directly. */}
            <div className="contents lg:col-span-12 lg:grid lg:grid-cols-[7fr_6fr_6fr] lg:gap-6">
              {topProblem && (
                <KpiTile
                  color="purple"
                  label="Top problem"
                  value={topProblem.category}
                  valueClassName="[--max:1.25rem] leading-[2.75rem] lg:[--max:1.75rem]"
                  icon={Tag}
                  href={reviewsHref({ category: topProblem.category })}
                  linkLabel={`See ${topProblem.category} reviews`}
                >
                  <p className="mt-1 text-body">
                    {topProblem.sharePct}%{" "}
                    <span className="max-lg:hidden">of reviews </span>·{" "}
                    {topProblem.count}
                    <span className="max-lg:hidden"> reviews</span>
                  </p>
                </KpiTile>
              )}

              <KpiTile
                color="green"
                label="Claims verified"
                value={`${kept}/${claims}`}
                icon={ShieldCheck}
                href={`/reports/${report.week}#verification`}
                linkLabel="How the claims were checked"
                className="order-last col-span-2 lg:order-none lg:col-span-1"
              >
                <p className="mt-1 text-body">
                  {report.claims_dropped} dropped · quotes, IDs and numbers
                  checked
                </p>
              </KpiTile>

              <KpiTile
                color="blue"
                label="Release alerts"
                value={report.alerts.length}
                icon={Zap}
                href={`/reports/${report.week}`}
                linkLabel="Read the latest report"
              >
                {report.comparisons_tested !== null && (
                  <p className="mt-1 text-body">
                    <span className="lg:hidden">of </span>
                    <span className="max-lg:hidden">from </span>
                    {report.comparisons_tested}{" "}
                    <span className="max-lg:hidden">version </span>comparisons
                  </p>
                )}
              </KpiTile>
            </div>
          </div>

          {/* Reviews by category */}
          <ChartPanel
            headingId="by-category"
            heading="Reviews by category"
            subtitle={
              <span className="max-lg:hidden">
                This week, all apps · share of reviews · count
              </span>
            }
            legend={
              <Legend
                items={[
                  { label: "problem", color: CHART.accent },
                  { label: "other", color: CHART.context },
                ]}
              />
            }
            chart={<CategoryBarChart totals={totals} />}
            table={
              <DataTable
                caption="Reviews by category this week, all apps"
                rows={totals}
                rowKey={(total) => total.category}
                columns={[
                  {
                    header: "Category",
                    rowHeader: true,
                    className: "font-mono text-ui",
                    cell: (total) => total.category,
                  },
                  {
                    header: "Share",
                    align: "right",
                    cell: (total) => `${total.sharePct}%`,
                  },
                  {
                    header: "Reviews",
                    align: "right",
                    cell: (total) => formatCount(total.count),
                  },
                  {
                    header: "Type",
                    cell: (total) => (total.problem ? "problem" : "other"),
                  },
                ]}
              />
            }
          />

          {/* Apps this week */}
          <section
            aria-labelledby="apps-table"
            className="overflow-hidden rounded-card border border-line bg-card"
          >
            <h2 id="apps-table" className="sr-only">
              Apps this week
            </h2>
            <DataTable
              caption="Apps this week"
              rows={apps}
              rowKey={(app) => app.id}
              columns={[
                {
                  header: "App",
                  rowHeader: true,
                  className: "font-semibold text-text",
                  cell: (app) => (
                    <Link
                      href={`/apps/${app.id}`}
                      className="flex items-center gap-3 hover:underline"
                    >
                      <AppAvatar initials={appInitials(app.name)} />
                      {app.name}
                    </Link>
                  ),
                },
                {
                  header: "Reviews",
                  align: "right",
                  cell: (app) => formatCount(app.last_7_days.reviews),
                },
                {
                  header: "Avg rating",
                  align: "right",
                  cell: (app) => (
                    <Rating
                      value={app.last_7_days.avg_rating}
                      className="justify-end tabular-nums"
                    />
                  ),
                },
                {
                  header: "1–2 star",
                  align: "right",
                  cell: (app) => `${app.last_7_days.low_rating_share_pct}%`,
                },
                {
                  header: "Top problem category",
                  cell: (app) => (
                    <span className="flex items-center gap-2">
                      <CategoryChip
                        category={app.last_7_days.top_problem.category}
                      />
                      {app.last_7_days.top_problem.share_pct}%
                    </span>
                  ),
                },
                {
                  header: "Open",
                  headerHidden: true,
                  tableOnly: true,
                  className: "w-12",
                  cell: () => (
                    <ChevronRight
                      aria-hidden="true"
                      className="size-5 text-muted"
                      strokeWidth={1.8}
                    />
                  ),
                },
              ]}
              // Phones: one tappable row per app instead of a wide table.
              mobileRow={(app) => (
                <div className="relative flex items-center gap-3">
                  <AppAvatar initials={appInitials(app.name)} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <Link
                        href={`/apps/${app.id}`}
                        className="font-semibold text-text after:absolute after:inset-0"
                      >
                        {app.name}
                      </Link>
                      <Rating value={app.last_7_days.avg_rating} />
                    </div>
                    <p className="text-ui text-muted">
                      {formatCount(app.last_7_days.reviews)} reviews ·{" "}
                      {app.last_7_days.low_rating_share_pct}% 1–2 star
                    </p>
                    <p className="mt-1.5 flex items-center gap-2 text-ui text-text">
                      <CategoryChip
                        category={app.last_7_days.top_problem.category}
                      />
                      {app.last_7_days.top_problem.share_pct}%
                    </p>
                  </div>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-5 shrink-0 text-muted"
                    strokeWidth={1.8}
                  />
                </div>
              )}
            />
          </section>
        </div>

        {/* Right rail */}
        <aside
          aria-label="Latest report"
          className="flex min-w-0 flex-col gap-6"
        >
          <section className="rounded-card border border-line2 bg-linear-to-b from-report-from to-report-to p-6 lg:p-8">
            <div className="flex items-center justify-between gap-3">
              <VerifiedBadge size="md">
                {kept} of {claims} verified
              </VerifiedBadge>
              <span className="text-ui text-muted">
                {formatShortDate(report.generated_at)}
              </span>
            </div>
            <p className="mt-4 flex items-center gap-2 text-body text-text max-lg:hidden">
              <Sparkles
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.8}
              />
              Latest weekly report
            </p>
            <h2 className="mt-3 text-card-title font-semibold text-text lg:text-[1.375rem] lg:leading-8">
              {report.headline}
            </h2>
            {highlights.length > 0 && (
              <ul className="mt-4 flex flex-col gap-2 text-ui text-muted max-lg:hidden">
                {highlights.map(({ app, row, statement }) => (
                  <li key={app} className="line-clamp-2">
                    •{" "}
                    {row ? (
                      <>
                        {appName(app)} {row.category}{" "}
                        <Change pts={row.change_pts} problem /> to{" "}
                        {row.this_share_pct}%, {row.high_this_week} high
                      </>
                    ) : (
                      statement
                    )}
                  </li>
                ))}
              </ul>
            )}
            <ButtonLink
              href={`/reports/${report.week}`}
              variant="primary"
              arrow
              className="mt-6 w-full"
            >
              Read report
            </ButtonLink>
          </section>

          <section aria-labelledby="verified-quotes">
            <div className="flex items-baseline justify-between">
              <h2
                id="verified-quotes"
                className="text-section font-semibold text-text"
              >
                Verified quotes
              </h2>
              <Link
                href={`/reports/${report.week}`}
                className="text-body text-accent hover:underline"
              >
                See all
                <span className="sr-only"> quotes in the latest report</span>
              </Link>
            </div>
            <ul className="mt-4 flex flex-col gap-4">
              {quotes.map((item) => {
                const name = appName(item.review?.app ?? "");
                return (
                  <li key={item.quote}>
                    <figure className="rounded-card border border-line bg-card p-5">
                      <div className="flex gap-3">
                        <AppAvatar initials={appInitials(name)} />
                        <div className="min-w-0 flex-1">
                          <figcaption className="flex items-baseline justify-between gap-2">
                            <span className="font-semibold text-text">
                              {name}
                            </span>
                            {item.review && (
                              <span className="text-caption text-muted">
                                {formatShortDate(item.review.created_at)}
                              </span>
                            )}
                          </figcaption>
                          <blockquote className="mt-1 text-body text-text">
                            <p>“{item.quote}”</p>
                          </blockquote>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {item.review && (
                              <Rating value={item.review.rating} />
                            )}
                            {item.review && (
                              <SeverityBadge severity={item.review.severity} />
                            )}
                            {item.verified && <VerifiedBadge />}
                          </div>
                        </div>
                      </div>
                    </figure>
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
