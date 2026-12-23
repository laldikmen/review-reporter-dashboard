import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { checkUpdate } from "./check-data-update";

let root: string;
beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "rr-update-"));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

/** Writes a tiny export: one file per report, and the reviews. */
function data(name: string, reports: Record<string, string>, ids: string[]) {
  const dir = path.join(root, name);
  mkdirSync(path.join(dir, "reports"), { recursive: true });
  const write = (file: string, json: unknown) =>
    writeFileSync(path.join(dir, file), JSON.stringify(json));
  write(
    "weeks.json",
    Object.keys(reports).map((week) => ({ week })),
  );
  write(
    "reviews.json",
    ids.map((review_id) => ({ review_id })),
  );
  for (const [week, headline] of Object.entries(reports))
    write(`reports/${week}.json`, { week, headline });
  return dir;
}

const today = new Date("2026-12-21T09:30:00Z");

describe("checkUpdate", () => {
  it("finds the new report and counts the new reviews", () => {
    const current = data("current", { "2026-12-14": "old" }, ["a"]);
    const next = data("next", { "2026-12-21": "new", "2026-12-14": "old" }, [
      "a",
      "b",
      "c",
    ]);
    expect(checkUpdate(next, current, today)).toEqual({
      week: "2026-12-21",
      newReviews: 2,
    });
  });

  it("reports nothing new when the repo has the newest report", () => {
    const current = data("current", { "2026-12-21": "new" }, ["a"]);
    expect(checkUpdate(current, current, today).week).toBeNull();
  });

  it.each([
    [
      "a review is lost",
      { "2026-12-21": "n", "2026-12-14": "old" },
      ["b"],
      /missing from the export: 1/,
    ],
    [
      "an old report changed",
      { "2026-12-21": "n", "2026-12-14": "edited" },
      ["a"],
      /2026-12-14 changed/,
    ],
    [
      "an old report is gone",
      { "2026-12-21": "n" },
      ["a"],
      /2026-12-14 is missing/,
    ],
    [
      "the agent stopped running",
      { "2026-12-07": "n" },
      ["a"],
      /weekly run fail/,
    ],
  ])("stops when %s", (_, reports, ids, message) => {
    const current = data("current", { "2026-12-14": "old" }, ["a"]);
    const next = data("next", reports as Record<string, string>, ids);
    expect(() => checkUpdate(next, current, today)).toThrow(message);
  });
});
