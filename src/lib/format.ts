/**
 * Formatting for display. All dates are shown in UTC, the time zone the
 * pipeline runs in, so a page looks the same for every visitor and the
 * server and browser never disagree.
 */
import type { Store } from "./schemas";

const DAY_MS = 24 * 60 * 60 * 1000;

function utc(options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
}
const fullDate = utc({ day: "numeric", month: "short", year: "numeric" });
const dayMonth = utc({ day: "numeric", month: "short" });
const dayOnly = utc({ day: "numeric" });

/** "2026-12-14T08:05:00+00:00" -> "14 Dec 2026". */
export function formatDate(iso: string): string {
  return fullDate.format(new Date(iso));
}

/** "2026-12-11T15:39:41+00:00" -> "11 Dec". */
export function formatShortDate(iso: string): string {
  return dayMonth.format(new Date(iso));
}

/**
 * A review week from its Monday: "2026-12-07" -> "7–13 Dec",
 * or "30 Nov – 6 Dec" when it crosses a month.
 */
export function formatWeekRange(weekStart: string, withYear = false): string {
  const start = new Date(weekStart);
  const end = new Date(start.getTime() + 6 * DAY_MS);
  const sameMonth = start.getUTCMonth() === end.getUTCMonth();
  const range = sameMonth
    ? `${dayOnly.format(start)}–${dayMonth.format(end)}`
    : `${dayMonth.format(start)} – ${dayMonth.format(end)}`;
  return withYear ? `${range} ${end.getUTCFullYear()}` : range;
}

/** 1801 -> "1,801". */
export function formatCount(n: number): string {
  return n.toLocaleString("en-US");
}

/** apple -> "App Store", play -> "Google Play" (or "Play" when short). */
export function storeLabel(store: Store, short = false): string {
  if (store === "apple") return "App Store";
  return short ? "Play" : "Google Play";
}

/** 4 -> "4 pts", 1 -> "1 pt" (no sign; arrows show the direction). */
export function formatPts(change: number): string {
  const size = Math.abs(change);
  return `${size} ${size === 1 ? "pt" : "pts"}`;
}

/** Adds `days` to an ISO timestamp. */
export function addDays(iso: string, days: number): Date {
  return new Date(new Date(iso).getTime() + days * DAY_MS);
}
