/**
 * Zod schemas for the JSON files in data/, one per file.
 *
 * The files are written by `review-reporter export-dashboard` in the Python
 * project. Each schema states what the dashboard relies on; if the export
 * changes shape, loading fails with the file name and the failing field
 * instead of rendering wrong numbers.
 *
 * Each schema also gives a TypeScript type (z.infer), so the types below are
 * never written by hand and can't drift from the checks.
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// Shared building blocks
// ---------------------------------------------------------------------------

/** The 11 labels the classifier uses (described in meta.json). */
export const Category = z.enum([
  "bug_crash",
  "performance",
  "monetization",
  "ads",
  "ux_design",
  "core_experience",
  "feature_request",
  "account_access",
  "support",
  "praise",
  "other",
]);
export type Category = z.infer<typeof Category>;

/** apple = App Store, play = Google Play. */
export const Store = z.enum(["apple", "play"]);
export type Store = z.infer<typeof Store>;

export const Severity = z.enum(["low", "medium", "high"]);
export type Severity = z.infer<typeof Severity>;

export const Sentiment = z.enum(["positive", "neutral", "negative"]);
export type Sentiment = z.infer<typeof Sentiment>;

/** App id used in file names and URLs, e.g. "clash-royale". */
export const AppId = z
  .string()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "expected a lowercase app id like clash-royale",
  );
export type AppId = z.infer<typeof AppId>;

/** A calendar date, "2026-12-14". Report weeks and week starts use this. */
export const IsoDate = z.iso.date();

/** A timestamp with a UTC offset, "2026-12-14T08:05:00+00:00". */
export const IsoDateTime = z.iso.datetime({ offset: true });

const Count = z.number().int().nonnegative();
/** A whole-number percentage, 0 to 100. */
const Pct = z.number().int().min(0).max(100);
const Rating = z.number().int().min(1).max(5);
/** A p-value after Holm correction. */
const PValue = z.number().min(0).max(1);

// ---------------------------------------------------------------------------
// meta.json: export info, category definitions, alert rule
// ---------------------------------------------------------------------------

export const MetaSchema = z.object({
  exported_at: IsoDateTime,
  /** Time of the newest report included in the export. */
  as_of: IsoDateTime,
  label_model: z.string(),
  prompt_version: z.string(),
  reviews: Count,
  labeled_reviews: Count,
  /** One description per category; every category must be present. */
  categories: z.record(Category, z.string()),
  alert_rule: z.object({
    alpha: PValue,
    min_increase_pts: z.number().nonnegative(),
    min_count: Count,
    not_alerted: z.array(Category),
  }),
});
export type Meta = z.infer<typeof MetaSchema>;

// ---------------------------------------------------------------------------
// apps.json: one entry per app
// ---------------------------------------------------------------------------

export const AppSchema = z.object({
  id: AppId,
  name: z.string(),
  /** Kind of app, e.g. "game" or "finance". */
  category: z.string(),
  reviews: Count,
  stores: z.array(
    z.object({
      store: Store,
      reviews: Count,
      avg_rating: z.number().min(1).max(5),
      first_review: IsoDate,
      last_review: IsoDate,
    }),
  ),
  last_7_days: z.object({
    reviews: Count,
    avg_rating: z.number().min(1).max(5),
    low_rating_share_pct: Pct,
    top_problem: z.object({
      category: Category,
      n: Count,
      share_pct: Pct,
    }),
  }),
});
export type App = z.infer<typeof AppSchema>;

export const AppsSchema = z.array(AppSchema);

// ---------------------------------------------------------------------------
// weeks.json: the list of posted reports, newest first
// ---------------------------------------------------------------------------

export const WeekSummarySchema = z.object({
  /** Report date; the report itself is reports/<week>.json. */
  week: IsoDate,
  generated_at: IsoDateTime,
  headline: z.string(),
  claims_kept: Count,
  claims_dropped: Count,
  alerts: Count,
});
export type WeekSummary = z.infer<typeof WeekSummarySchema>;

export const WeeksSchema = z.array(WeekSummarySchema);

// ---------------------------------------------------------------------------
// reports/<week>.json: one posted weekly report, exactly as sent to Slack
// ---------------------------------------------------------------------------

/** A review cited as evidence for a finding (no reviewer name). */
export const CitedReviewSchema = z.object({
  review_id: z.string(),
  app: AppId,
  store: Store,
  rating: Rating,
  app_version: z.string().nullable(),
  created_at: IsoDateTime,
  category: Category,
  severity: Severity,
});
export type CitedReview = z.infer<typeof CitedReviewSchema>;

export const FindingSchema = z.object({
  statement: z.string(),
  /** Quotes copied word for word from the cited reviews. */
  quotes: z.array(z.string()),
  review_ids: z.array(z.string()),
  reviews: z.array(CitedReviewSchema),
});
export type Finding = z.infer<typeof FindingSchema>;

/** A release alert: a category grew significantly on a new version. */
export const ReportAlertSchema = z.object({
  app: AppId,
  store: Store,
  category: Category,
  new_version: z.string(),
  old_version: z.string(),
  k_new: Count,
  n_new: Count,
  k_old: Count,
  n_old: Count,
  new_pct: Pct,
  old_pct: Pct,
  change_pts: z.number(),
  p_adjusted: PValue.nullable(),
  p_text: z.string().nullable(),
  is_alert: z.boolean(),
});
export type ReportAlert = z.infer<typeof ReportAlertSchema>;

/** Category counts for one app: this week against last week. */
export const ReportCategoryRowSchema = z.object({
  app: AppId,
  category: Category,
  this_week: Count,
  last_week: Count,
  high_this_week: Count,
  this_share_pct: Pct,
  last_share_pct: Pct,
  /** Change in share, in percentage points (negative = fewer). */
  change_pts: z.number(),
});
export type ReportCategoryRow = z.infer<typeof ReportCategoryRowSchema>;

/** Category counts for one app version. */
export const ReportVersionRowSchema = z.object({
  app: AppId,
  store: Store,
  app_version: z.string(),
  newest: z.boolean(),
  category: Category,
  n: Count,
  share_pct: Pct,
});
export type ReportVersionRow = z.infer<typeof ReportVersionRowSchema>;

export const ReportSchema = z.object({
  week: IsoDate,
  generated_at: IsoDateTime,
  /** File name of the report in the Python project. */
  source: z.string(),
  label_model: z.string().nullable(),
  prompt_version: z.string().nullable(),
  headline: z.string(),
  findings: z.array(FindingSchema),
  claims_kept: Count,
  claims_dropped: Count,
  alerts: z.array(ReportAlertSchema),
  comparisons_tested: Count.nullable(),
  categories: z.array(ReportCategoryRowSchema),
  versions: z.array(ReportVersionRowSchema),
});
export type Report = z.infer<typeof ReportSchema>;

// ---------------------------------------------------------------------------
// trends/<app>.json: category share per week
// ---------------------------------------------------------------------------

export const TrendsSchema = z.object({
  app: AppId,
  weeks: z.array(
    z.object({
      week_start: IsoDate,
      reviews: Count,
      categories: z.array(
        z.object({
          category: Category,
          n: Count,
          share_pct: Pct,
          /** Reviews in this category labeled high severity. */
          high: Count,
        }),
      ),
    }),
  ),
});
export type Trends = z.infer<typeof TrendsSchema>;

// ---------------------------------------------------------------------------
// releases/<app>.json: newest version against the previous one, per store
// ---------------------------------------------------------------------------

const VersionInfo = z.object({ version: z.string(), reviews: Count });

export const ReleaseCategorySchema = z.object({
  category: Category,
  newest_n: Count,
  newest_pct: Pct,
  previous_n: Count,
  /** Missing when the store has no previous version to compare with. */
  previous_pct: Pct.optional(),
  /** Fisher exact test, Holm-corrected. Null when the category isn't tested. */
  p_adjusted: PValue.nullable(),
  p_text: z.string().nullable(),
  is_alert: z.boolean(),
});
export type ReleaseCategory = z.infer<typeof ReleaseCategorySchema>;

export const ReleasesSchema = z.object({
  app: AppId,
  comparisons_tested: Count,
  stores: z.array(
    z.object({
      store: Store,
      newest: VersionInfo,
      /** Null when only one version has reviews. */
      previous: VersionInfo.nullable(),
      categories: z.array(ReleaseCategorySchema),
    }),
  ),
});
export type Releases = z.infer<typeof ReleasesSchema>;

// ---------------------------------------------------------------------------
// reviews.json: every labeled review (no reviewer names or ids)
// ---------------------------------------------------------------------------

export const ReviewSchema = z.object({
  review_id: z.string(),
  app: AppId,
  store: Store,
  rating: Rating,
  title: z.string().nullable(),
  text: z.string(),
  app_version: z.string().nullable(),
  created_at: IsoDateTime,
  /** Monday of the review's week. */
  week_start: IsoDate,
  category: Category,
  severity: Severity,
  sentiment: Sentiment,
  /** The feature the review talks about, if any. */
  feature: z.string().nullable(),
});
export type Review = z.infer<typeof ReviewSchema>;

/**
 * A review the agent hasn't labeled yet: when the model skips one, the agent
 * tries again on its next run. All label fields are empty together; a review
 * with only some of them is an error.
 */
const UnlabeledReviewSchema = ReviewSchema.extend({
  category: z.null(),
  severity: z.null(),
  sentiment: z.null(),
  feature: z.null(),
});

/** The classified reviews. Ones without labels are checked, then left out. */
export const ReviewsSchema = z
  .array(
    z.discriminatedUnion("category", [ReviewSchema, UnlabeledReviewSchema]),
  )
  .transform((reviews) =>
    reviews.filter((review): review is Review => review.category !== null),
  );
