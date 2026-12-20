"use client";
// Client component: Recharts measures the card and draws in the browser.

import { useId } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  usePlotArea,
  useXAxisScale,
  useYAxisScale,
  type TooltipContentProps,
} from "recharts";

import { useMediaQuery } from "@/components/ui/use-media-query";
import {
  niceMax,
  spreadLabels,
  type TrendRow,
  type TrendSeries,
} from "@/lib/chart-data";
import { formatCount, formatShortDate } from "@/lib/format";
import type { Category } from "@/lib/schemas";

import { CHART, TICK } from "./chart-theme";

const STEP = 5;
const LABEL_GAP = 18;

const share = (category: Category) => (row: TrendRow) =>
  row.values[category]?.share ?? 0;
const color = (series: TrendSeries) =>
  series.focus ? CHART.accent : CHART.context;

/**
 * Weekly share of each category. The focus category is the violet line with
 * a soft fill; the others are gray context, named at their ends. Phones show
 * only the focus line, as in the mobile design.
 */
export function TrendLineChart({
  rows,
  series,
}: {
  rows: TrendRow[];
  series: TrendSeries[];
}) {
  const wide = useMediaQuery("(min-width: 1024px)");
  const gradientId = `trend-fill-${useId().replace(/:/g, "")}`;
  const shown = wide ? series : series.slice(0, 1);
  const focus = shown.find((s) => s.focus);
  const context = shown.filter((s) => !s.focus);
  const yMax = niceMax(
    rows.flatMap((row) => shown.map((s) => share(s.category)(row))),
    STEP,
  );
  const ticks = Array.from({ length: yMax / STEP + 1 }, (_, i) => i * STEP);
  const last = rows.at(-1);

  const summary = last
    ? `Share of each week's reviews, ${formatShortDate(rows[0]!.week)} to ${formatShortDate(last.week)}. ` +
      shown
        .map(
          (s) =>
            `${s.category}: ${rows.map((row) => `${share(s.category)(row)}%`).join(", ")}`,
        )
        .join(". ") +
      "."
    : "No weeks to show.";

  return (
    <div className="h-60 lg:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={rows}
          margin={{ top: 12, right: wide ? 176 : 8, bottom: 0, left: 0 }}
          title="Problem categories by week, line chart"
          desc={summary}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={CHART.accent} stopOpacity={0.28} />
              <stop offset="100%" stopColor={CHART.accent} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={CHART.grid} />
          <XAxis
            dataKey="week"
            scale="point"
            padding={{ left: 16, right: 16 }}
            tickFormatter={formatShortDate}
            tick={TICK}
            tickMargin={10}
            axisLine={false}
            tickLine={false}
            interval={wide ? 0 : "preserveStartEnd"}
          />
          <YAxis
            domain={[0, yMax]}
            ticks={ticks}
            tickFormatter={(value: number) => `${value}%`}
            tick={TICK}
            width={44}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ stroke: CHART.muted, strokeWidth: 1 }}
            isAnimationActive={false}
            content={(props: TooltipContentProps) => (
              <TrendTooltip {...props} series={shown} />
            )}
          />
          {focus && (
            <Area
              dataKey={share(focus.category)}
              stroke="none"
              fill={`url(#${gradientId})`}
              tooltipType="none"
              activeDot={false}
            />
          )}
          {context.map((s) => (
            <Line
              key={s.category}
              name={s.category}
              dataKey={share(s.category)}
              stroke={CHART.context}
              strokeWidth={2}
              dot={false}
              activeDot={{
                r: 4,
                fill: CHART.context,
                stroke: CHART.surface,
                strokeWidth: 2,
              }}
            />
          ))}
          {focus && (
            <Line
              name={focus.category}
              dataKey={share(focus.category)}
              stroke={CHART.accent}
              strokeWidth={2}
              dot={(props: { cx?: number; cy?: number; index?: number }) =>
                props.index === rows.length - 1 ? (
                  <circle
                    key="end"
                    cx={props.cx}
                    cy={props.cy}
                    r={5}
                    fill={CHART.accent}
                    stroke={CHART.surface}
                    strokeWidth={2}
                  />
                ) : (
                  <g key={props.index} />
                )
              }
              activeDot={{
                r: 5,
                fill: CHART.accent,
                stroke: CHART.surface,
                strokeWidth: 2,
              }}
            />
          )}
          {wide && last && <EndLabels last={last} series={shown} />}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Names each line at its right end ("monetization 18%"). Labels that would
 * overlap are spread apart, with a thin leader line back to their line.
 */
function EndLabels({
  last,
  series,
}: {
  last: TrendRow;
  series: TrendSeries[];
}) {
  const xScale = useXAxisScale();
  const yScale = useYAxisScale();
  const plot = usePlotArea();
  if (!xScale || !yScale || !plot) return null;

  const x = Number(xScale(last.week));
  const lineYs = series.map((s) => Number(yScale(share(s.category)(last))));
  const labelYs = spreadLabels(
    lineYs,
    LABEL_GAP,
    plot.y + 6,
    plot.y + plot.height - 6,
  );
  const labelX = x + 22;

  return (
    <g aria-hidden="true">
      {series.map((s, i) => {
        const lineY = lineYs[i]!;
        const labelY = labelYs[i]!;
        return (
          <g key={s.category}>
            {Math.abs(labelY - lineY) > 2 && (
              <polyline
                points={`${x + 7},${lineY} ${labelX - 10},${labelY} ${labelX - 4},${labelY}`}
                fill="none"
                stroke={CHART.muted}
                strokeWidth={1}
              />
            )}
            <text
              x={labelX}
              y={labelY}
              dy="0.35em"
              fontSize={14}
              fill={s.focus ? CHART.text : CHART.muted}
              fontWeight={s.focus ? 600 : 400}
            >
              {s.category} {share(s.category)(last)}%
            </text>
          </g>
        );
      })}
    </g>
  );
}

function TrendTooltip({
  active,
  payload,
  series,
}: TooltipContentProps & { series: TrendSeries[] }) {
  const row = payload?.[0]?.payload as TrendRow | undefined;
  if (!active || !row) return null;
  return (
    <div className="min-w-44 rounded-input border border-line2 bg-card2 px-3 py-2 text-ui shadow-lg">
      <p className="text-muted">
        Week of {formatShortDate(row.week)} · {formatCount(row.reviews)} reviews
      </p>
      <ul className="mt-1.5 flex flex-col gap-1">
        {series.map((s) => {
          const value = row.values[s.category];
          return (
            <li key={s.category} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-0.5 w-3 shrink-0 rounded-pill"
                style={{ backgroundColor: color(s) }}
              />
              <strong className="font-semibold text-text tabular-nums">
                {value?.share ?? 0}%
              </strong>
              <span className="text-muted">
                {value?.n ?? 0} ·{" "}
                <span className="font-mono">{s.category}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
