// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Review } from "@/lib/schemas";

import { LoadMore } from "./load-more";

const review = (n: number): Review => ({
  review_id: `play:${n}`,
  app: "duolingo",
  store: "play",
  rating: 1,
  title: null,
  text: `Review number ${n}`,
  app_version: "6.108.3",
  created_at: "2026-12-13T10:00:00+00:00",
  week_start: "2026-12-07",
  category: "bug_crash",
  severity: "high",
  sentiment: "negative",
  feature: null,
});

const filters = {
  category: "bug_crash",
  sort: "severity",
  page: 1,
  pageSize: 2,
} as const;
const apps = [{ id: "duolingo", name: "Duolingo", initials: "Du" }];

function mockApi(...responses: (Review[] | "error")[]) {
  const fetchMock = vi.fn();
  for (const items of responses) {
    fetchMock.mockResolvedValueOnce(
      items === "error"
        ? new Response("{}", { status: 500 })
        : Response.json({ items, page: 2, pageCount: 3, total: 5 }),
    );
  }
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("LoadMore", () => {
  it("fetches the next page with the same filters and adds it", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi([review(3), review(4)]);
    render(
      <LoadMore
        filters={filters}
        pageCount={3}
        total={5}
        shown={2}
        apps={apps}
      />,
    );
    expect(screen.getByText("Showing 2 of 5")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Load more" }));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/reviews?category=bug_crash&page=2&pageSize=2",
    );
    expect(await screen.findByText("Review number 3")).toBeInTheDocument();
    expect(screen.getByText("Showing 4 of 5")).toBeInTheDocument();
    expect(screen.getByText("Loaded 2 more reviews")).toBeInTheDocument();
    // Focus moves to the first new review.
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByText("Review number 3").closest("li"),
      ),
    );
  });

  it("hides the button after the last page", async () => {
    const user = userEvent.setup();
    mockApi([review(3), review(4)]);
    render(
      <LoadMore
        filters={filters}
        pageCount={2}
        total={4}
        shown={2}
        apps={apps}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Load more" }));
    await screen.findByText("Review number 4");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("offers to try again when the request fails", async () => {
    const user = userEvent.setup();
    mockApi("error", [review(3)]);
    render(
      <LoadMore
        filters={filters}
        pageCount={3}
        total={5}
        shown={2}
        apps={apps}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Load more" }));
    const retry = await screen.findByRole("button", { name: "Try again" });
    expect(
      screen.getAllByText("Couldn't load more reviews.").length,
    ).toBeGreaterThan(0);

    await user.click(retry);
    expect(await screen.findByText("Review number 3")).toBeInTheDocument();
  });
});
