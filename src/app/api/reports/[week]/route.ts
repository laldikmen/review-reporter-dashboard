/**
 * GET /api/reports/2026-12-14
 *
 * Rendering: dynamic (runs per request), so it can answer 400 for a
 * malformed week as well as 404 for a week with no report.
 *
 * 200 the report, exactly as exported
 * 400 { error } if the week isn't a YYYY-MM-DD date
 * 404 { error } if there is no report for that week
 * 500 { error } if the data can't be loaded
 */
import { NextResponse } from "next/server";

import { loadReport, loadWeeks } from "@/lib/data";
import { IsoDate } from "@/lib/schemas";

type Context = { params: Promise<{ week: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { week } = await params;
  if (!IsoDate.safeParse(week).success) {
    return NextResponse.json(
      { error: `Invalid week "${week}": expected a date like 2026-12-14` },
      { status: 400 },
    );
  }

  try {
    const weeks = await loadWeeks();
    if (!weeks.some((summary) => summary.week === week)) {
      return NextResponse.json(
        { error: `No report for the week of ${week}` },
        { status: 404 },
      );
    }
    return NextResponse.json(await loadReport(week));
  } catch (error) {
    console.error(`GET /api/reports/${week} failed`, error);
    return NextResponse.json(
      { error: "Could not load the report" },
      { status: 500 },
    );
  }
}
