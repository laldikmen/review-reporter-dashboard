"use client";
// Client component for the "All reports / With release alerts" switch. The
// cards are plain links, so the list works without JavaScript; the switch
// only hides cards that have no alert.

import { ArrowUpRight, FileText } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Pill } from "@/components/ui/badges";
import { formatDate } from "@/lib/format";
import type { WeekSummary } from "@/lib/schemas";

import { AlertsChip, ClaimsChip } from "./report-chips";

export type ReportListItem = WeekSummary & { appCount: number };

const FILTERS = [
  { value: "all", label: "All reports" },
  { value: "alerts", label: "With release alerts" },
] as const;

export function ReportList({
  reports,
  children,
}: {
  reports: ReportListItem[];
  /** The page header, shown left of the switch. */
  children: React.ReactNode;
}) {
  const [filter, setFilter] =
    useState<(typeof FILTERS)[number]["value"]>("all");
  const shown =
    filter === "all" ? reports : reports.filter((report) => report.alerts > 0);
  const latest = reports[0]?.week;

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        {children}
        <div
          role="group"
          aria-label="Show"
          className="flex self-start rounded-pill border border-line bg-panel p-1 lg:self-auto"
        >
          {FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={filter === option.value}
              onClick={() => setFilter(option.value)}
              className={`h-10 rounded-pill px-4 text-ui font-semibold lg:text-body ${
                filter === option.value
                  ? "border border-line2 bg-card2 text-text"
                  : "text-muted hover:text-text"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Announced to screen readers when the switch changes the list. */}
      <p aria-live="polite" className="sr-only">
        {shown.length} of {reports.length} reports shown
      </p>

      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
        {shown.map((report) => {
          const isLatest = report.week === latest;
          return (
            <li
              key={report.week}
              className={`relative flex flex-col rounded-card border p-5 hover:border-line2 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent lg:p-6 ${
                isLatest
                  ? "border-accent/40 bg-linear-to-b from-report-from to-report-to"
                  : "border-line bg-card"
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Decorative: hidden on very narrow phones to fit the date and pill. */}
                <span className="grid size-11 shrink-0 place-items-center rounded-input border border-line2 bg-card2 text-text max-[359px]:hidden">
                  <FileText
                    aria-hidden="true"
                    className="size-5"
                    strokeWidth={1.8}
                  />
                </span>
                <div className="min-w-0">
                  <h2 className="text-card-title font-semibold whitespace-nowrap text-text">
                    {/* The ::after layer makes the whole card the link's click area. */}
                    <Link
                      href={`/reports/${report.week}`}
                      className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none"
                    >
                      {formatDate(report.week)}
                    </Link>
                  </h2>
                  <p className="truncate font-mono text-caption text-muted">
                    /reports/{report.week}
                  </p>
                </div>
                {isLatest && (
                  <Pill
                    tone="accent"
                    className="ml-1 lg:h-8 lg:px-3 lg:text-ui"
                  >
                    Latest
                  </Pill>
                )}
                <span
                  aria-hidden="true"
                  className="ml-auto grid size-11 shrink-0 place-items-center rounded-pill border border-line2 text-text"
                >
                  <ArrowUpRight className="size-5" strokeWidth={1.8} />
                </span>
              </div>
              <p className="mt-4 text-body text-text lg:text-card-title lg:leading-7 lg:font-normal">
                {report.headline}
              </p>
              <div className="mt-auto flex flex-wrap gap-2 pt-4">
                <ClaimsChip
                  kept={report.claims_kept}
                  dropped={report.claims_dropped}
                />
                <AlertsChip count={report.alerts} />
                <Pill>
                  {report.appCount} app{report.appCount === 1 ? "" : "s"}
                </Pill>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
