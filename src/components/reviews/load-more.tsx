"use client";
// Client component: on phones, "Load more" fetches the next page from
// GET /api/reviews (the same search the page ran on the server) and adds
// the reviews below the ones already shown.

import { useEffect, useRef, useState } from "react";

import { buttonClass } from "@/components/ui/button-link";
import { toSearchParams, type ReviewFilters } from "@/lib/review-filters";
import type { Review } from "@/lib/schemas";

import { ReviewCard } from "./review-card";

type AppInfo = { id: string; name: string; initials: string };

type ApiPage = {
  items: Review[];
  page: number;
  pageCount: number;
  total: number;
};

export function LoadMore({
  filters,
  pageCount,
  total,
  shown,
  apps,
}: {
  /** The search the page shows (page = the server-rendered page). */
  filters: ReviewFilters;
  pageCount: number;
  total: number;
  /** Reviews already on the page from the server. */
  shown: number;
  apps: AppInfo[];
}) {
  const [items, setItems] = useState<Review[]>([]);
  const [page, setPage] = useState(filters.page);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState("");
  /** First review of the latest batch: it gets focus once it is shown. */
  const [firstNewId, setFirstNewId] = useState<string>();
  const firstNewRef = useRef<HTMLLIElement>(null);

  // Move focus to the first new review, so keyboard and screen reader users
  // continue where the new content starts.
  useEffect(() => {
    if (firstNewId) firstNewRef.current?.focus();
  }, [firstNewId]);

  const appInfo = (id: string) =>
    apps.find((app) => app.id === id) ?? {
      id,
      name: id,
      initials: id.slice(0, 2),
    };

  async function loadNext() {
    setState("loading");
    const next = page + 1;
    try {
      const response = await fetch(
        `/api/reviews?${toSearchParams({ ...filters, page: next })}`,
      );
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as ApiPage;
      setItems((current) => [...current, ...data.items]);
      setPage(next);
      setState("idle");
      setMessage(`Loaded ${data.items.length} more reviews`);
      setFirstNewId(data.items[0]?.review_id);
    } catch {
      setState("error");
      setMessage("Couldn't load more reviews.");
    }
  }

  const showing = shown + items.length;

  return (
    <>
      {items.length > 0 && (
        <ul className="mt-3 flex flex-col gap-3">
          {items.map((review) => (
            <li
              key={review.review_id}
              ref={review.review_id === firstNewId ? firstNewRef : undefined}
              tabIndex={review.review_id === firstNewId ? -1 : undefined}
              className="rounded-card outline-none focus-visible:outline-2 focus-visible:outline-accent"
            >
              <ReviewCard review={review} app={appInfo(review.app)} />
            </li>
          ))}
        </ul>
      )}
      <p aria-live="polite" className="sr-only">
        {message}
      </p>
      {state === "error" && (
        <p className="mt-3 text-center text-ui text-high-fg">
          Couldn&apos;t load more reviews.
        </p>
      )}
      <p className="mt-4 text-center text-ui text-muted">
        Showing {showing} of {total}
      </p>
      {page < pageCount && (
        <button
          type="button"
          onClick={loadNext}
          disabled={state === "loading"}
          className={`${buttonClass("secondary")} mt-3 w-full disabled:opacity-60`}
        >
          {state === "loading"
            ? "Loading…"
            : state === "error"
              ? "Try again"
              : "Load more"}
        </button>
      )}
    </>
  );
}
