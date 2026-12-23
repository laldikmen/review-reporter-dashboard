import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  DATA_DIR,
  DataFileError,
  formatPath,
  loadApps,
  loadMeta,
  loadReleases,
  loadReport,
  loadReviews,
  loadTrends,
  loadWeeks,
} from "@/lib/data";
import type { Meta, Report, Review, Trends } from "@/lib/schemas";

/** Awaits a promise that should reject and returns the error message. */
async function messageOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error("expected the promise to reject");
}

describe("loaders accept the real exported data", () => {
  it("loads meta, apps, weeks and reviews", async () => {
    const [meta, apps, weeks, reviews] = await Promise.all([
      loadMeta(),
      loadApps(),
      loadWeeks(),
      loadReviews(),
    ]);

    expect(apps.map((a) => a.id)).toEqual([
      "clash-royale",
      "duolingo",
      "revolut",
    ]);
    expect(weeks.length).toBeGreaterThan(0);
    // The files agree with each other. Only classified reviews are loaded.
    expect(reviews).toHaveLength(meta.labeled_reviews);
    expect(apps.reduce((sum, a) => sum + a.reviews, 0)).toBe(meta.reviews);
  });

  it("loads the report for every week in weeks.json", async () => {
    const weeks = await loadWeeks();
    for (const summary of weeks) {
      const report = await loadReport(summary.week);
      expect(report.week).toBe(summary.week);
      expect(report.headline).toBe(summary.headline);
      expect(report.alerts).toHaveLength(summary.alerts);
    }
  });

  it("loads trends and releases for every app in apps.json", async () => {
    const apps = await loadApps();
    for (const app of apps) {
      expect((await loadTrends(app.id)).app).toBe(app.id);
      expect((await loadReleases(app.id)).app).toBe(app.id);
    }
  });
});

describe("loaders reject malformed data with a clear message", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "rr-data-"));
  });
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  /** Copies a real data file into the temp dir after applying `change` to it. */
  async function writeBroken<T>(file: string, change: (json: T) => void) {
    const json = JSON.parse(
      await readFile(path.join(DATA_DIR, file), "utf8"),
    ) as T;
    change(json);
    await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
    await writeFile(path.join(dir, file), JSON.stringify(json));
  }

  it("names the file and the field when a value has the wrong type", async () => {
    await writeBroken<Meta>("meta.json", (meta) => {
      Object.assign(meta, { reviews: "lots" });
    });

    const error = await loadMeta(dir).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DataFileError);
    expect((error as DataFileError).file).toBe("meta.json");
    expect((error as Error).message).toMatchInlineSnapshot(`
      "Data file meta.json: does not match the expected shape:
        - reviews: Invalid input: expected number, received string"
    `);
  });

  it("gives the full path to a field deep inside a report", async () => {
    await writeBroken<Report>("reports/2026-12-14.json", (report) => {
      report.findings[0].reviews[1].rating = 7;
    });

    await expect(loadReport("2026-12-14", dir)).rejects.toThrow(
      /reports\/2026-12-14\.json[\s\S]*findings\[0\]\.reviews\[1\]\.rating: Too big/,
    );
  });

  it("rejects a category the dashboard doesn't know", async () => {
    await writeBroken<Trends>("trends/revolut.json", (trends) => {
      Object.assign(trends.weeks[2].categories[0], { category: "crashes" });
    });

    await expect(loadTrends("revolut", dir)).rejects.toThrow(
      /weeks\[2\]\.categories\[0\]\.category: Invalid option/,
    );
  });

  it("lists at most 10 problems and counts the rest", async () => {
    await writeBroken<Review[]>("reviews.json", (reviews) => {
      for (const review of reviews.slice(0, 25))
        Reflect.deleteProperty(review, "text");
    });

    const message = await messageOf(loadReviews(dir));
    expect(message).toContain(
      "[0].text: Invalid input: expected string, received undefined",
    );
    expect(message).toContain("... and 15 more");
    expect(message.split("\n  - ")).toHaveLength(11); // header + 10 issues
  });

  it("leaves out a review the agent hasn't labeled, but not a half-labeled one", async () => {
    const unlabel = { category: null, severity: null, sentiment: null };
    await writeBroken<Review[]>("reviews.json", (reviews) => {
      reviews.splice(3);
      Object.assign(reviews[1], { ...unlabel, feature: null });
    });
    expect(await loadReviews(dir)).toHaveLength(2);

    const half = path.join(dir, "half");
    await mkdir(half);
    const file = JSON.parse(
      await readFile(path.join(dir, "reviews.json"), "utf8"),
    );
    file[1].severity = "high";
    await writeFile(path.join(half, "reviews.json"), JSON.stringify(file));
    await expect(loadReviews(half)).rejects.toThrow(/\[1\]\.severity/);
  });

  it("reports a file that is not valid JSON", async () => {
    await writeFile(path.join(dir, "apps.json"), '[{"id": "revolut",');
    await expect(loadApps(dir)).rejects.toThrow(
      /^Data file apps\.json: is not valid JSON/,
    );
  });

  it("reports a missing file", async () => {
    await expect(loadWeeks(dir)).rejects.toThrow(
      "Data file weeks.json: could not be read",
    );
  });

  it("refuses weeks and app ids that could escape the data folder", async () => {
    await expect(loadReport("../meta")).rejects.toThrow(
      /Invalid report week "\.\.\/meta"/,
    );
    await expect(loadTrends("../../package")).rejects.toThrow(/Invalid app id/);
    await expect(loadReleases("Revolut")).rejects.toThrow(/Invalid app id/);
  });
});

describe("formatPath", () => {
  it("writes array indexes in brackets and keys with dots", () => {
    expect(formatPath([])).toBe("(root)");
    expect(formatPath([3, "text"])).toBe("[3].text");
    expect(formatPath(["stores", 0, "previous", "version"])).toBe(
      "stores[0].previous.version",
    );
  });
});
