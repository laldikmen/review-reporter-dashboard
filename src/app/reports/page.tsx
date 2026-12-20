// Rendering: static (SSG). The list of reports changes only when a new
// export is deployed, so it is built once. The filter switch runs in the
// browser over the already-built list.
import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";

import { TopBar } from "@/components/layout/top-bar";
import { ReportList } from "@/components/reports/report-list";
import { buttonClass } from "@/components/ui/button-link";
import { loadReport, loadWeeks } from "@/lib/data";

export const metadata: Metadata = {
  title: "Reports",
  description: "Every weekly review report, as it was posted to Slack.",
};

const METHODOLOGY_URL = "https://github.com/laldikmen/review-reporter#readme";

export default async function ReportsPage() {
  const weeks = await loadWeeks();
  const reports = await Promise.all(
    weeks.map(async (week) => {
      const report = await loadReport(week.week);
      return {
        ...week,
        appCount: new Set(report.categories.map((row) => row.app)).size,
      };
    }),
  );

  return (
    <>
      <TopBar crumbs={[{ label: "Reports" }]} />
      <ReportList reports={reports}>
        <div>
          <h1 className="text-title font-semibold text-text lg:text-[2.75rem] lg:leading-[3.25rem]">
            Weekly reports
          </h1>
          <p className="mt-1 text-body text-muted lg:text-card-title">
            {reports.length} reports · every claim checked against the database
            before it was posted to Slack
          </p>
        </div>
      </ReportList>

      <section
        aria-labelledby="claim-rules"
        className="mt-6 flex flex-col gap-4 rounded-card border border-line bg-card p-5 lg:flex-row lg:items-center lg:gap-6 lg:p-6"
      >
        <span className="grid size-14 shrink-0 place-items-center rounded-quote border border-line2 bg-card2 text-accent">
          <ShieldCheck
            aria-hidden="true"
            className="size-7"
            strokeWidth={1.8}
          />
        </span>
        <div className="min-w-0 flex-1">
          <h2
            id="claim-rules"
            className="text-card-title font-semibold text-text lg:text-section"
          >
            How a claim is kept
          </h2>
          <p className="mt-1 text-body text-muted">
            Each quote must appear word for word in the cited review, the review
            ID must exist, and every number must match the SQL result. A claim
            that fails any check is dropped, not rewritten.
          </p>
        </div>
        <a
          href={METHODOLOGY_URL}
          className={`${buttonClass("secondary")} self-start lg:self-auto`}
        >
          Methodology
          <span className="sr-only"> (GitHub README)</span>
        </a>
      </section>
    </>
  );
}
