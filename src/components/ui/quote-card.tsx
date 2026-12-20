import { formatShortDate, storeLabel } from "@/lib/format";
import type { QuoteEvidence } from "@/lib/insights";

import { AppAvatar } from "../layout/logo";
import { Pill, Rating, SeverityBadge, VerifiedBadge } from "./badges";

/**
 * One quote from a report, with the review it came from. "Verified" means
 * this site found the quote word for word in that review when it was built.
 * Without `verified` (a review shown on its own, not a report quote) there is
 * no badge and long text is cut to four lines.
 */
export function QuoteCard({
  evidence,
  app,
  compact = false,
}: {
  evidence: Omit<QuoteEvidence, "verified"> & { verified?: boolean };
  /** Shows the app name and date on top (used outside a per-app section). */
  app?: { name: string; initials: string };
  compact?: boolean;
}) {
  const { quote, review, verified } = evidence;
  return (
    <figure className="flex h-full flex-col rounded-quote border border-line bg-card2 p-5">
      {app && (
        <div className="mb-2 flex items-center gap-3">
          <AppAvatar initials={app.initials} />
          <span className="text-body font-semibold text-text">{app.name}</span>
          {review && (
            <span className="ml-auto text-caption text-muted">
              {formatShortDate(review.created_at)}
            </span>
          )}
        </div>
      )}
      <blockquote
        className={`text-body text-text ${app ? "pl-11" : ""} ${verified === undefined ? "line-clamp-4" : ""}`}
      >
        <p>“{quote}”</p>
      </blockquote>
      <figcaption className={`mt-auto ${app ? "pl-11" : ""}`}>
        {review && !compact && (
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted">
            <Rating value={review.rating} />
            <span>{storeLabel(review.store)}</span>
            {review.app_version && <span>{review.app_version}</span>}
            {!app && <span>{formatShortDate(review.created_at)}</span>}
          </p>
        )}
        <div className="mt-3 flex items-center gap-2">
          {review && compact && <Rating value={review.rating} />}
          {review && <SeverityBadge severity={review.severity} />}
          {verified === true && <VerifiedBadge />}
          {verified === false && <Pill tone="medium">Not found in review</Pill>}
          {review && !compact && (
            <code
              title={review.review_id}
              className="ml-auto min-w-0 truncate font-mono text-caption text-muted"
            >
              <span className="sr-only">Review ID </span>
              {review.review_id}
            </code>
          )}
        </div>
      </figcaption>
    </figure>
  );
}
