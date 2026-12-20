"use client";
// Client component: on mobile only the top 5 rows show until "Show all" is
// pressed (as in the Figma mobile frame). Desktop always shows every row.

import { useId, useState } from "react";

import type { CategoryTotal } from "@/lib/insights";

const MOBILE_ROWS = 5;

/**
 * Horizontal bars for this week's categories. Problem categories are violet,
 * the rest gray, and every bar also has its numbers as text, so the chart is
 * readable without seeing color or shape.
 */
export function CategoryBars({ totals }: { totals: CategoryTotal[] }) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const max = Math.max(1, ...totals.map((t) => t.count));

  return (
    <>
      <ul id={listId} className="mt-4 flex flex-col gap-1">
        {totals.map((total, index) => (
          <li
            key={total.category}
            className={`grid grid-cols-[minmax(7.5rem,9rem)_1fr_auto] items-center gap-4 py-1.5 lg:grid-cols-[13rem_1fr_6rem] ${
              index >= MOBILE_ROWS && !expanded ? "max-lg:hidden" : ""
            }`}
          >
            <span className="truncate text-body text-text">
              {total.category}
            </span>
            <span aria-hidden="true" className="h-2.5 rounded-pill bg-track">
              <span
                className={`block h-full min-w-2.5 rounded-pill ${total.problem ? "bg-accent" : "bg-chart-context"}`}
                style={{ width: `${(total.count / max) * 100}%` }}
              />
            </span>
            <span className="text-right text-body text-text tabular-nums">
              {total.sharePct}%
              <span className="hidden text-muted lg:inline">
                {" "}
                · {total.count}
              </span>
              <span className="sr-only">
                , {total.count} reviews
                {total.problem ? ", problem category" : ""}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {totals.length > MOBILE_ROWS && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded((open) => !open)}
          className="mt-3 text-body text-accent hover:underline lg:hidden"
        >
          {expanded ? "Show fewer" : `Show all ${totals.length} categories`}
        </button>
      )}
    </>
  );
}
