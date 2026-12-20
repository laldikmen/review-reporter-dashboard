"use client";
// Shown when any page fails while rendering. The layout (sidebar, menu)
// stays, so people can still move around.
import { ErrorState } from "@/components/ui/error-state";

export default function PageError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState error={error} reset={reset} title="Something went wrong">
      This page couldn&apos;t be shown. Try again, or go back to the overview.
    </ErrorState>
  );
}
