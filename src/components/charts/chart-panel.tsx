"use client";
// The card around a chart: title, legend, and a "Table view" switch that
// swaps the chart for a table with the same numbers.

import { Table2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import { buttonClass } from "@/components/ui/button-link";

export function ChartPanel({
  headingId,
  heading,
  subtitle,
  legend,
  chart,
  table,
  note,
  className = "",
}: {
  headingId: string;
  heading: ReactNode;
  subtitle?: ReactNode;
  legend?: ReactNode;
  chart: ReactNode;
  table: ReactNode;
  note?: ReactNode;
  className?: string;
}) {
  const [showTable, setShowTable] = useState(false);

  return (
    <section
      aria-labelledby={headingId}
      className={`min-w-0 rounded-card border border-line bg-card p-5 lg:p-7 ${className}`}
    >
      {/* Container query: in a wide card the legend sits beside the
          button (as in Figma); in a narrow one it drops under the title. */}
      <div className="@container">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 @2xl:grid-cols-[minmax(0,1fr)_auto_auto]">
          <div className="min-w-0">
            <h2
              id={headingId}
              className="text-card-title font-semibold text-text lg:text-section"
            >
              {heading}
            </h2>
            {subtitle && <p className="text-ui text-muted">{subtitle}</p>}
          </div>
          {legend && !showTable && (
            <div className="col-span-2 row-start-2 @2xl:col-span-1 @2xl:col-start-2 @2xl:row-start-1 @2xl:self-center">
              {legend}
            </div>
          )}
          <button
            type="button"
            aria-pressed={showTable}
            onClick={() => setShowTable((on) => !on)}
            className={`${buttonClass("secondary", "sm")} col-start-2 row-start-1 aria-pressed:border-accent aria-pressed:text-accent @2xl:col-start-3`}
          >
            <Table2 aria-hidden="true" className="size-4" strokeWidth={1.8} />
            Table view
          </button>
        </div>
      </div>
      <div className="mt-4">{showTable ? table : chart}</div>
      {note && <div className="mt-4 text-ui text-muted">{note}</div>}
    </section>
  );
}

/** Legend entries: a key shaped like the mark (dot for bars, short line for lines). */
export function Legend({
  items,
}: {
  items: { label: string; color: string; shape?: "dot" | "line" }[];
}) {
  return (
    <ul className="flex items-center gap-4 text-ui text-muted">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={
              item.shape === "line"
                ? "h-0.5 w-3.5 rounded-pill"
                : "size-2.5 rounded-pill"
            }
            style={{ backgroundColor: item.color }}
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
