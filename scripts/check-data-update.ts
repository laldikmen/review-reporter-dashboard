// Compares a new export with the data in the repo, before the weekly job
// opens a pull request. Run: node scripts/check-data-update.ts <new> <current>
//
// It stops with an error if something looks wrong that the other checks
// can't see: a review that disappeared, an old report that changed, or an
// agent that stopped running. The shape of the files is checked by the build.
import { appendFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";

/** The agent runs every 7 days; one more day leaves room for a late run. */
const MAX_REPORT_AGE_DAYS = 8;

type Week = { week: string };
type Review = { review_id: string };

export type Update = {
  /** The new report's date, or null if the repo already has it. */
  week: string | null;
  newReviews: number;
};

function read<T>(folder: string, file: string): T {
  return JSON.parse(readFileSync(path.join(folder, file), "utf8")) as T;
}

export function checkUpdate(
  newData: string,
  currentData: string,
  today = new Date(),
): Update {
  const newWeeks = read<Week[]>(newData, "weeks.json").map((w) => w.week);
  const currentWeeks = read<Week[]>(currentData, "weeks.json").map(
    (w) => w.week,
  );
  const newest = [...newWeeks].sort().at(-1);
  if (!newest) throw new Error("The export has no reports.");

  const age = (today.getTime() - new Date(newest).getTime()) / 86_400_000;
  if (age > MAX_REPORT_AGE_DAYS)
    throw new Error(
      `The newest report is from ${newest}. Did the agent's weekly run fail?`,
    );

  for (const week of currentWeeks) {
    if (!newWeeks.includes(week))
      throw new Error(`The report of ${week} is missing from the export.`);
    const file = `reports/${week}.json`;
    if (!isDeepStrictEqual(read(newData, file), read(currentData, file)))
      throw new Error(`The report of ${week} changed after it was posted.`);
  }

  const newIds = new Set(
    read<Review[]>(newData, "reviews.json").map((r) => r.review_id),
  );
  const current = read<Review[]>(currentData, "reviews.json");
  const lost = current.filter((r) => !newIds.has(r.review_id)).length;
  if (lost > 0) throw new Error(`Reviews missing from the export: ${lost}.`);

  return {
    week: currentWeeks.includes(newest) ? null : newest,
    newReviews: newIds.size - current.length,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [newData, currentData] = process.argv.slice(2);
  if (!newData || !currentData)
    throw new Error("Usage: check-data-update.ts <new data> <current data>");
  const { week, newReviews } = checkUpdate(newData, currentData);
  console.log(
    week
      ? `New report: ${week}, with ${newReviews} new reviews.`
      : "The repo already has the newest report.",
  );
  // Pass the result on to the next steps of the GitHub job.
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `week=${week ?? ""}\nnew_reviews=${newReviews}\n`,
    );
}
