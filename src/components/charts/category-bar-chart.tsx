"use client";
// Client component: Recharts measures the card and draws in the browser.
// The card keeps its height from the first paint, so nothing jumps.

import { useId, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  useChartWidth,
  type TooltipContentProps,
} from "recharts";

import { useMediaQuery } from "@/components/ui/use-media-query";
import type { CategoryTotal } from "@/lib/insights";

import { CHART } from "./chart-theme";

const MOBILE_ROWS = 5;

/**
 * This week's categories as horizontal bars: problem categories violet, the
 * rest gray, each bar ending in its share and count. Phones show the top 5
 * until "Show all" is pressed.
 */
export function CategoryBarChart({ totals }: { totals: CategoryTotal[] }) {
  const wide = useMediaQuery("(min-width: 1024px)");
  const [expanded, setExpanded] = useState(false);
  const chartId = useId();
  const shown = wide || expanded ? totals : totals.slice(0, MOBILE_ROWS);
  const max = Math.max(1, ...totals.map((total) => total.count));
  const byCategory = new Map<string, CategoryTotal>(
    totals.map((total) => [total.category, total]),
  );
  const top = totals[0];

  // Height comes from CSS, so the server-rendered card already has the
  // right size on phones (5 rows) and desktops (every row).
  const phoneRows = expanded
    ? totals.length
    : Math.min(MOBILE_ROWS, totals.length);
  const sizeStyle = {
    "--rows-sm": phoneRows,
    "--rows-lg": totals.length,
  } as React.CSSProperties;

  return (
    <>
      <div
        id={chartId}
        style={sizeStyle}
        className="h-[calc(var(--rows-sm)*40px)] lg:h-[calc(var(--rows-lg)*40px)]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={shown}
            layout="vertical"
            margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
            barSize={10}
            title="Reviews by category, bar chart"
            desc={
              top
                ? `${shown.length} categories. The biggest is ${top.category} at ${top.sharePct}% (${top.count} reviews). Use Table view for every number.`
                : undefined
            }
          >
            <XAxis type="number" hide domain={[0, max]} />
            <YAxis
              type="category"
              dataKey="category"
              width={wide ? 208 : 148}
              axisLine={false}
              tickLine={false}
              tick={CategoryTick}
            />
            <YAxis
              yAxisId="values"
              orientation="right"
              type="category"
              dataKey="category"
              width={wide ? 104 : 48}
              axisLine={false}
              tickLine={false}
              tick={(props: TickProps) => (
                <ValueTick
                  {...props}
                  total={byCategory.get(String(props.payload?.value))}
                  wide={wide}
                />
              )}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.04)", stroke: "none" }}
              isAnimationActive={false}
              content={BarTooltip}
            />
            <Bar
              dataKey="count"
              radius={5}
              minPointSize={10}
              background={{ fill: CHART.track, radius: 5 }}
            >
              {shown.map((total) => (
                <Cell
                  key={total.category}
                  fill={total.problem ? CHART.accent : CHART.context}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {totals.length > MOBILE_ROWS && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={chartId}
          onClick={() => setExpanded((open) => !open)}
          className="mt-3 text-body text-accent hover:underline lg:hidden"
        >
          {expanded ? "Show fewer" : `Show all ${totals.length} categories`}
        </button>
      )}
    </>
  );
}

// What Recharts passes to a custom axis tick (only the parts used here).
type TickProps = { y?: number | string; payload?: { value?: unknown } };

function CategoryTick({ y, payload }: TickProps) {
  return (
    <text x={0} y={y} dy="0.35em" fill={CHART.text} fontSize={16}>
      {String(payload?.value ?? "")}
    </text>
  );
}

function ValueTick({
  y,
  total,
  wide,
}: TickProps & { total?: CategoryTotal; wide: boolean }) {
  const width = useChartWidth() ?? 0;
  if (!total) return null;
  return (
    <text
      x={width}
      y={y}
      dy="0.35em"
      textAnchor="end"
      fill={CHART.text}
      fontSize={16}
    >
      {total.sharePct}%
      {wide && <tspan fill={CHART.muted}> · {total.count}</tspan>}
    </text>
  );
}

function BarTooltip({ active, payload }: TooltipContentProps) {
  const total = payload?.[0]?.payload as CategoryTotal | undefined;
  if (!active || !total) return null;
  return (
    <div className="rounded-input border border-line2 bg-card2 px-3 py-2 text-ui shadow-lg">
      <p className="flex items-center gap-2">
        <strong className="text-body font-semibold text-text tabular-nums">
          {total.sharePct}%
        </strong>
        <span className="text-muted">{total.count} reviews</span>
      </p>
      <p className="flex items-center gap-1.5 text-muted">
        <span
          aria-hidden="true"
          className="size-2 rounded-pill"
          style={{
            backgroundColor: total.problem ? CHART.accent : CHART.context,
          }}
        />
        <span className="font-mono text-text">{total.category}</span>·{" "}
        {total.problem ? "problem" : "other"}
      </p>
    </div>
  );
}
