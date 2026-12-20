"use client";
// Shown when the reviews search fails. The filters are in the URL, so
// "Try again" runs the same search.
import { ErrorState } from "@/components/ui/error-state";

export default function ReviewsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState error={error} reset={reset} title="Couldn't load reviews">
      Something went wrong on our side. Your filters are still in the address
      bar, so nothing is lost.
    </ErrorState>
  );
}
