// No "use client": this renders on the server in the first page of results
// and in the browser for reviews added by "Load more".

import { AppAvatar } from "@/components/layout/logo";
import { CategoryChip, Rating, SeverityBadge } from "@/components/ui/badges";
import { formatShortDate, storeLabel } from "@/lib/format";
import type { Review } from "@/lib/schemas";

/** Title in bold (App Store reviews have one), then the text. */
export function ReviewText({ review }: { review: Review }) {
  return (
    <>
      {review.title && <span className="font-semibold">{review.title}. </span>}
      {review.text}
    </>
  );
}

/** A review as a card (phones). */
export function ReviewCard({
  review,
  app,
}: {
  review: Review;
  app: { name: string; initials: string };
}) {
  return (
    <article
      aria-label={`${app.name} review, ${formatShortDate(review.created_at)}`}
      className="rounded-card border border-line bg-card p-4"
    >
      <div className="flex items-center gap-3">
        <AppAvatar initials={app.initials} />
        <span className="text-body font-semibold text-text">{app.name}</span>
        <span className="ml-auto text-caption text-muted">
          {storeLabel(review.store, true)} ·{" "}
          {formatShortDate(review.created_at)}
        </span>
      </div>
      <p className="mt-3 line-clamp-3 text-body text-text">
        <ReviewText review={review} />
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Rating value={review.rating} />
        <CategoryChip category={review.category} />
        <SeverityBadge severity={review.severity} />
      </div>
    </article>
  );
}
