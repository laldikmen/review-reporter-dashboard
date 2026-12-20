/**
 * Typed loaders for the exported JSON in data/.
 *
 * Every loader reads one file, parses it and validates it with its Zod schema
 * from ./schemas. If anything is wrong, it throws a DataFileError that names
 * the file and the failing field, so a bad export fails the build loudly
 * instead of showing wrong numbers.
 *
 * These run on the server only (at build time for static pages); they use the
 * file system, so never import this file from a "use client" component.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { z } from "zod";

import {
  AppId,
  AppsSchema,
  IsoDate,
  MetaSchema,
  ReleasesSchema,
  ReportSchema,
  ReviewsSchema,
  TrendsSchema,
  WeeksSchema,
} from "./schemas";

/** Where the exported JSON lives: <project root>/data. */
export const DATA_DIR = path.join(process.cwd(), "data");

/** How many validation problems to list before "... and N more". */
const MAX_ISSUES_SHOWN = 10;

/** Thrown when a data file is missing, isn't JSON, or doesn't match its schema. */
export class DataFileError extends Error {
  constructor(
    /** The file, relative to the data folder, e.g. "reports/2026-12-14.json". */
    readonly file: string,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(`Data file ${file}: ${message}`, options);
    this.name = "DataFileError";
  }
}

/** Turns a Zod path like ["findings", 0, "quotes"] into "findings[0].quotes". */
export function formatPath(issuePath: readonly PropertyKey[]): string {
  if (issuePath.length === 0) return "(root)";
  return issuePath
    .map((key, i) =>
      typeof key === "number"
        ? `[${key}]`
        : `${i === 0 ? "" : "."}${String(key)}`,
    )
    .join("");
}

function formatIssues(issues: readonly z.core.$ZodIssue[]): string {
  const lines = issues
    .slice(0, MAX_ISSUES_SHOWN)
    .map((issue) => `  - ${formatPath(issue.path)}: ${issue.message}`);
  const hidden = issues.length - MAX_ISSUES_SHOWN;
  if (hidden > 0) lines.push(`  ... and ${hidden} more`);
  return lines.join("\n");
}

/**
 * Files already read, by full path. The data only changes with a new deploy,
 * so each file is read and validated once per server process instead of on
 * every request (reviews.json alone is 2 MB). In `pnpm dev`, restart the
 * server after replacing files in data/.
 */
const cache = new Map<string, Promise<unknown>>();

/**
 * Reads data/<file>, parses it as JSON and validates it with `schema`.
 * Returns the typed data, or throws a DataFileError.
 */
export function readDataFile<S extends z.ZodType>(
  file: string,
  schema: S,
  dataDir: string = DATA_DIR,
): Promise<z.infer<S>> {
  const fullPath = path.join(dataDir, file);
  const cached = cache.get(fullPath);
  if (cached) return cached as Promise<z.infer<S>>;

  const result = readAndValidate(file, fullPath, schema);
  cache.set(fullPath, result);
  // Don't keep a failure: the next call should try again.
  result.catch(() => cache.delete(fullPath));
  return result;
}

async function readAndValidate<S extends z.ZodType>(
  file: string,
  fullPath: string,
  schema: S,
): Promise<z.infer<S>> {
  let text: string;
  try {
    text = await readFile(fullPath, "utf8");
  } catch (error) {
    throw new DataFileError(file, "could not be read", { cause: error });
  }

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new DataFileError(file, `is not valid JSON (${reason})`, {
      cause: error,
    });
  }

  const result = schema.safeParse(json);
  if (!result.success) {
    throw new DataFileError(
      file,
      `does not match the expected shape:\n${formatIssues(result.error.issues)}`,
      { cause: result.error },
    );
  }
  return result.data;
}

/**
 * Checks a value that ends up in a file path (a week or an app id) before
 * touching the file system. These come from URLs later, so this also stops
 * paths like "../secret" from being read.
 */
function checkPathPart<S extends z.ZodType<string>>(
  schema: S,
  value: string,
  what: string,
): string {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error(
      `Invalid ${what} ${JSON.stringify(value)}: ${result.error.issues[0]?.message}`,
    );
  }
  return result.data;
}

// ---------------------------------------------------------------------------
// One loader per file. `dataDir` is only for tests; pages use the default.
// ---------------------------------------------------------------------------

export async function loadMeta(dataDir?: string) {
  return readDataFile("meta.json", MetaSchema, dataDir);
}

export async function loadApps(dataDir?: string) {
  return readDataFile("apps.json", AppsSchema, dataDir);
}

/** The posted reports, newest first. */
export async function loadWeeks(dataDir?: string) {
  return readDataFile("weeks.json", WeeksSchema, dataDir);
}

/** One weekly report. `week` is the report date, e.g. "2026-12-14". */
export async function loadReport(week: string, dataDir?: string) {
  const safeWeek = checkPathPart(IsoDate, week, "report week");
  return readDataFile(`reports/${safeWeek}.json`, ReportSchema, dataDir);
}

/** Category share per week for one app, e.g. "revolut". */
export async function loadTrends(app: string, dataDir?: string) {
  const safeApp = checkPathPart(AppId, app, "app id");
  return readDataFile(`trends/${safeApp}.json`, TrendsSchema, dataDir);
}

/** Newest app version against the previous one, per store. */
export async function loadReleases(app: string, dataDir?: string) {
  const safeApp = checkPathPart(AppId, app, "app id");
  return readDataFile(`releases/${safeApp}.json`, ReleasesSchema, dataDir);
}

/** Every labeled review. About 2 MB, so load it only where it is needed. */
export async function loadReviews(dataDir?: string) {
  return readDataFile("reviews.json", ReviewsSchema, dataDir);
}
