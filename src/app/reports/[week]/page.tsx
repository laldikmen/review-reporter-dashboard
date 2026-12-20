// Rendering: static (SSG) with generateStaticParams: one page per exported
// report, built at build time. Reports never change after they are posted,
// so there is nothing to refresh. A week with no report calls notFound(),
// which shows this folder's not-found.tsx.
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AppAvatar } from "@/components/layout/logo";
import { TopBar } from "@/components/layout/top-bar";
import { AlertsChip, ClaimsChip } from "@/components/reports/report-chips";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Pill } from "@/components/ui/badges";
import { ButtonLink, buttonClass } from "@/components/ui/button-link";
import { Change } from "@/components/ui/change";
import { QuoteCard } from "@/components/ui/quote-card";
import {
  loadApps,
  loadMeta,
  loadReport,
  loadReviews,
  loadWeeks,
} from "@/lib/data";
import { formatCount, formatDate, formatShortDate } from "@/lib/format";
import {
  categoryTotals,
  findingsByApp,
  indexReviews,
  problemCategories,
  verificationSummary,
  weekTotals,
} from "@/lib/insights";
import { appInitials, modelLabel } from "@/lib/nav";
import { IsoDate } from "@/lib/schemas";

type Props = { params: Promise<{ week: string }> };

export async function generateStaticParams() {
  const weeks = await loadWeeks();
  return weeks.map(({ week }) => ({ week }));
}

/** The week's summary, or undefined if there is no report for it. */
async function findWeek(week: string) {
  if (!IsoDate.safeParse(week).success) return undefined;
  const weeks = await loadWeeks();
  const index = weeks.findIndex((summary) => summary.week === week);
  return index === -1 ? undefined : { weeks, index };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { week } = await params;
  const found = await findWeek(week);
  if (!found) return { title: "Report not found" };
  return {
    title: `Report of ${formatDate(week)}`,
    description: found.weeks[found.index]!.headline,
  };
}

export default async function ReportPage({ params }: Props) {
  const { week } = await params;
  const found = await findWeek(week);
  if (!found) notFound();

  const [report, meta, apps, reviews] = await Promise.all([
    loadReport(week),
    loadMeta(),
    loadApps(),
    loadReviews(),
  ]);
  const appInfo = (id: string) => {
    const name = apps.find((app) => app.id === id)?.name ?? id;
    return { id, name, initials: appInitials(name) };
  };
  const reviewsById = indexReviews(reviews);
  const groups = findingsByApp(report, reviewsById);
  const check = verificationSummary(report, reviewsById);
  const { byApp } = weekTotals(report);
  const problems = problemCategories(meta);
  const reportApps = [...byApp.keys()].map(appInfo);
  const categories = categoryTotals(report, meta).map(
    ({ category }) => category,
  );
  const older = found.weeks[found.index + 1];
  const newer = found.weeks[found.index - 1];
  const labels = `${modelLabel(report.label_model ?? meta.label_model)} (prompt ${
    report.prompt_version ?? meta.prompt_version
  })`;

  const toc = [
    ...(report.alerts.length > 0
      ? [
          {
            href: "#release-alert",
            label: "Release alert",
            count: report.alerts.length,
          },
        ]
      : []),
    ...groups.map((group) => ({
      href: `#app-${group.app}`,
      label: appInfo(group.app).name,
      count: group.findings.length,
    })),
    { href: "#volume", label: "Volume by category", count: undefined },
  ];

  return (
    <>
      <TopBar
        crumbs={[
          { label: "Reports", href: "/reports" },
          { label: formatDate(report.week) },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
          {/* Hero */}
          <header className="rounded-card border border-line2 bg-linear-to-b from-report-from to-report-to p-5 lg:p-8">
            <p className="flex items-center gap-2 text-ui font-semibold text-text lg:text-body">
              <Sparkles
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.8}
              />
              Weekly report ·{" "}
              <span className="lg:hidden">{formatShortDate(report.week)}</span>
              <span className="max-lg:hidden">{formatDate(report.week)}</span>
            </p>
            <h1 className="mt-3 text-section font-semibold text-text lg:text-title">
              {report.headline}
            </h1>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="lg:hidden">
                <ClaimsChip
                  kept={report.claims_kept}
                  dropped={report.claims_dropped}
                />
              </span>
              <span className="max-lg:hidden">
                <ClaimsChip
                  kept={report.claims_kept}
                  dropped={report.claims_dropped}
                  long
                />
              </span>
              {report.alerts.length > 0 && (
                <>
                  <span className="lg:hidden">
                    <AlertsChip count={report.alerts.length} short />
                  </span>
                  <span className="max-lg:hidden">
                    <AlertsChip count={report.alerts.length} />
                  </span>
                </>
              )}
            </div>
            <p className="mt-3 text-caption text-muted max-lg:hidden">
              Labels by {labels} · numbers from SQL
            </p>
          </header>

          {report.alerts.map((alert, index) => (
            <AlertBanner
              key={`${alert.app}-${alert.store}-${alert.category}`}
              id={index === 0 ? "release-alert" : undefined}
              alert={alert}
              appName={appInfo(alert.app).name}
            />
          ))}

          {/* Phones: jump links to each app (the rail is below the content there) */}
          <nav
            aria-label="Apps in this report"
            className="flex gap-1 overflow-x-auto rounded-pill border border-line bg-panel p-1 xl:hidden"
          >
            {groups.map((group) => (
              <a
                key={group.app}
                href={`#app-${group.app}`}
                className="flex h-10 flex-1 items-center justify-center rounded-pill px-4 text-ui font-semibold whitespace-nowrap text-muted hover:bg-card2 hover:text-text"
              >
                {appInfo(group.app).name}
              </a>
            ))}
          </nav>

          {/* Findings per app */}
          {groups.map((group) => {
            const app = appInfo(group.app);
            return (
              <section
                key={group.app}
                id={`app-${group.app}`}
                aria-labelledby={`app-${group.app}-title`}
                className="scroll-mt-6 rounded-card border border-line bg-card p-4 lg:p-6"
              >
                <div className="flex items-center gap-3">
                  <AppAvatar initials={app.initials} />
                  <h2
                    id={`app-${group.app}-title`}
                    className="text-card-title font-semibold text-text lg:text-section"
                  >
                    {app.name}
                  </h2>
                  <Pill className="max-lg:hidden">
                    {group.findings.length} finding
                    {group.findings.length === 1 ? "" : "s"}
                  </Pill>
                  <ButtonLink
                    href={`/apps/${group.app}`}
                    size="sm"
                    arrow
                    className="ml-auto max-lg:hidden"
                  >
                    App page<span className="sr-only">: {app.name}</span>
                  </ButtonLink>
                </div>
                <ol className="divide-y divide-line">
                  {group.findings.map(({ finding, evidence }, index) => (
                    <li key={index} className="py-4 last:pb-0 lg:py-5">
                      <p className="text-body text-text">{finding.statement}</p>
                      <ul className="mt-3 grid gap-3 md:grid-cols-2">
                        {evidence.map((item) => (
                          <li key={item.quote}>
                            <QuoteCard evidence={item} />
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}

          {/* Category volume, per app */}
          <section
            id="volume"
            aria-labelledby="volume-title"
            className="scroll-mt-6 rounded-card border border-line bg-card p-4 lg:p-6"
          >
            <h2
              id="volume-title"
              className="text-card-title font-semibold text-text lg:text-section"
            >
              Volume by category
            </h2>
            <p className="text-ui text-muted">
              Share of each app&apos;s reviews this week, and the change from
              last week
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-body">
                <thead className="text-ui text-muted">
                  <tr className="border-b border-line">
                    <th scope="col" className="py-3 pr-4 font-medium">
                      Category
                    </th>
                    {reportApps.map((app) => (
                      <th
                        key={app.id}
                        scope="col"
                        className="px-4 py-3 text-right font-medium"
                      >
                        {app.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category) => (
                    <tr
                      key={category}
                      className="border-b border-line last:border-0"
                    >
                      <th
                        scope="row"
                        className="py-3 pr-4 font-mono text-ui font-normal text-text"
                      >
                        {category}
                      </th>
                      {reportApps.map((app) => {
                        const row = report.categories.find(
                          (r) => r.app === app.id && r.category === category,
                        );
                        return (
                          <td
                            key={app.id}
                            className="px-4 py-3 text-right tabular-nums"
                          >
                            {row ? (
                              <>
                                <span className="text-text">
                                  {row.this_share_pct}%
                                </span>{" "}
                                <span className="text-ui">
                                  <Change
                                    pts={row.change_pts}
                                    problem={problems.has(category)}
                                  />
                                </span>
                              </>
                            ) : (
                              <span className="text-muted">
                                <span aria-hidden="true">–</span>
                                <span className="sr-only">none</span>
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right rail */}
        <aside
          aria-label="About this report"
          className="flex min-w-0 flex-col gap-4"
        >
          <div className="flex flex-col gap-4 xl:sticky xl:top-8">
            <nav
              aria-label="In this report"
              className="rounded-card border border-line bg-card p-3 max-xl:hidden"
            >
              <h2 className="px-3 pt-1 pb-2 text-caption font-semibold text-muted">
                In this report
              </h2>
              <ul>
                {toc.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="flex h-10 items-center justify-between rounded-pill px-3 text-ui text-muted hover:bg-card2 hover:text-text"
                    >
                      {item.label}
                      {item.count !== undefined && (
                        <span className="grid size-6 place-items-center rounded-pill bg-card2 text-caption">
                          {item.count}
                        </span>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <section
              id="verification"
              aria-labelledby="verification-title"
              className="scroll-mt-6 rounded-card border border-line bg-card p-5"
            >
              <h2
                id="verification-title"
                className="text-caption font-semibold text-muted"
              >
                Verification
              </h2>
              <ul className="mt-3 flex flex-col gap-3 text-ui text-text">
                <CheckItem ok={check.quotesFound === check.quotes}>
                  {check.quotesFound} of {check.quotes} quotes found verbatim
                </CheckItem>
                <CheckItem ok={check.reviewIdsFound === check.reviewIds}>
                  {check.reviewIdsFound} of {check.reviewIds} review IDs exist
                </CheckItem>
                <CheckItem ok={report.claims_dropped === 0}>
                  {report.claims_kept} claims kept, {report.claims_dropped}{" "}
                  dropped by the pipeline&apos;s number check
                </CheckItem>
              </ul>
              <p className="mt-3 text-caption text-muted">
                Quotes and IDs re-checked by this site when it was built.
              </p>
            </section>

            <section
              aria-labelledby="week-volume"
              className="rounded-card border border-line bg-card p-5"
            >
              <h2
                id="week-volume"
                className="text-caption font-semibold text-muted"
              >
                Reviews this week
              </h2>
              <ul className="mt-3 flex flex-col gap-2.5">
                {reportApps.map((app) => (
                  <li
                    key={app.id}
                    className="flex items-center gap-3 text-ui text-text"
                  >
                    <AppAvatar initials={app.initials} />
                    {app.name}
                    <span className="ml-auto font-semibold tabular-nums">
                      {formatCount(byApp.get(app.id) ?? 0)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <nav aria-label="Other reports" className="grid grid-cols-2 gap-3">
              {older ? (
                <Link
                  href={`/reports/${older.week}`}
                  className={buttonClass("secondary")}
                >
                  <ArrowLeft
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={2}
                  />
                  <span className="sr-only">Previous report: </span>
                  {formatShortDate(older.week)}
                </Link>
              ) : (
                <DisabledNav>
                  <ArrowLeft
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={2}
                  />
                  Previous
                </DisabledNav>
              )}
              {newer ? (
                <Link
                  href={`/reports/${newer.week}`}
                  className={buttonClass("secondary")}
                >
                  <span className="sr-only">Next report: </span>
                  {formatShortDate(newer.week)}
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={2}
                  />
                </Link>
              ) : (
                <DisabledNav>
                  Next
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={2}
                  />
                </DisabledNav>
              )}
            </nav>
          </div>
        </aside>
      </div>
    </>
  );
}

function CheckItem({
  ok,
  children,
}: {
  ok: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-3">
      <span
        className={`grid size-6 shrink-0 place-items-center rounded-pill ${
          ok ? "bg-verified-bg text-verified-fg" : "bg-medium-bg text-medium-fg"
        }`}
      >
        {ok ? (
          <Check aria-hidden="true" className="size-3.5" strokeWidth={2.4} />
        ) : (
          <span aria-hidden="true">!</span>
        )}
      </span>
      <span className="pt-0.5">{children}</span>
    </li>
  );
}

/** Looks like a nav button but is plain text: there is no report that way. */
function DisabledNav({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-disabled="true"
      className="inline-flex h-11 items-center justify-center gap-2 rounded-pill border border-line text-body font-semibold text-muted/60"
    >
      {children}
    </span>
  );
}
