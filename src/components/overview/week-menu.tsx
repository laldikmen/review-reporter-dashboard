import { Calendar, ChevronDown } from "lucide-react";
import Link from "next/link";

import { formatDate, formatShortDate } from "@/lib/format";
import type { WeekSummary } from "@/lib/schemas";

/**
 * "Week ending 14 Dec ▾" in the top bar: a disclosure listing every report.
 * Built on <details>, so it opens with Enter or Space and needs no JavaScript.
 */
export function WeekMenu({
  weeks,
  current,
}: {
  weeks: WeekSummary[];
  current: string;
}) {
  return (
    <details className="group relative">
      <summary className="flex h-12 cursor-pointer list-none items-center gap-2 rounded-pill border border-line2 bg-card2 px-4 text-body font-semibold text-text hover:bg-card [&::-webkit-details-marker]:hidden">
        <Calendar aria-hidden="true" className="size-4" strokeWidth={1.8} />
        Week ending {formatShortDate(current)}
        <ChevronDown
          aria-hidden="true"
          className="size-4 group-open:rotate-180 motion-safe:transition-transform"
          strokeWidth={1.8}
        />
      </summary>
      <ul className="absolute right-0 z-20 mt-2 w-64 rounded-quote border border-line2 bg-card2 p-2 shadow-xl">
        {weeks.map((week) => (
          <li key={week.week}>
            <Link
              href={`/reports/${week.week}`}
              className="flex items-center justify-between rounded-input px-3 py-2.5 text-ui text-text hover:bg-card"
            >
              Report of {formatDate(week.week)}
              {week.week === current && (
                <span className="text-caption text-muted">Latest</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
