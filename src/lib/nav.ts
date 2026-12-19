/**
 * Navigation helpers with no file-system access, so both server and client
 * components can import them. The data for the nav comes from nav-data.ts.
 */

/** Everything the sidebar and the mobile menu show, built from data/ at build time. */
export type NavModel = {
  /** Number of posted reports, shown as a badge next to "Reports". */
  reportCount: number;
  apps: { id: string; name: string; initials: string }[];
  pipeline: PipelineStatus;
};

export type PipelineStatus = {
  healthy: boolean;
  /** Date of the newest report, e.g. "14 Dec 2026". */
  dataThrough: string;
  /** e.g. "Claude Haiku · prompt v2". */
  labels: string;
  /** e.g. "Mon 08:00 UTC". */
  nextRun: string;
};

/**
 * When the weekly job runs. This isn't in the exported JSON: it is the Cloud
 * Scheduler cron "0 8 * * 1" (Etc/UTC) in review-reporter/deploy/deploy.sh.
 * Update both together.
 */
export const PIPELINE_SCHEDULE = "Mon 08:00 UTC";

/**
 * The pipeline counts as healthy if, when the data was exported, the newest
 * report was at most this old: one weekly run plus a day of slack.
 */
export const MAX_REPORT_AGE_DAYS = 8;

/**
 * The value for a nav link's aria-current, or undefined if it isn't current.
 * - "page": the link points at exactly this page.
 * - "true": we are on a page inside the link's section (e.g. a single report
 *   under "Reports"); only when `matchNested` is set.
 */
export function ariaCurrent(
  pathname: string,
  href: string,
  matchNested = false,
): "page" | "true" | undefined {
  if (pathname === href) return "page";
  if (matchNested && href !== "/" && pathname.startsWith(`${href}/`))
    return "true";
  return undefined;
}

/** "Clash Royale" -> "CR", "Duolingo" -> "Du". */
export function appInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length > 1)
    return words
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  const word = words[0] ?? "";
  return word.slice(0, 1).toUpperCase() + word.slice(1, 2).toLowerCase();
}

/** "claude-haiku-5-5" -> "Claude Haiku". Unknown ids are shown as they are. */
export function modelLabel(modelId: string): string {
  const [vendor, family] = modelId.split("-");
  if (vendor !== "claude" || !family) return modelId;
  return `Claude ${family[0]?.toUpperCase()}${family.slice(1)}`;
}

/** "2026-12-14T08:05:00+00:00" -> "14 Dec 2026" (always in UTC). */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

/** Healthy if the newest report was at most MAX_REPORT_AGE_DAYS old at export time. */
export function isPipelineHealthy(asOf: string, exportedAt: string): boolean {
  const ageMs = new Date(exportedAt).getTime() - new Date(asOf).getTime();
  return ageMs <= MAX_REPORT_AGE_DAYS * 24 * 60 * 60 * 1000;
}
