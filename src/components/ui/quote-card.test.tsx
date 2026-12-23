// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { QuoteCard } from "./quote-card";

const evidence = {
  quote: "game does not start 99% hang",
  verified: true,
  review: {
    review_id: "play:123",
    app: "clash-royale",
    store: "play",
    rating: 1,
    app_version: "17.456.261206",
    created_at: "2026-12-11T10:00:00+00:00",
    severity: "high",
  },
} as React.ComponentProps<typeof QuoteCard>["evidence"];

describe("QuoteCard", () => {
  it("shows the quote with its rating, store, version, date and review ID", () => {
    render(<QuoteCard evidence={evidence} />);
    const card = screen.getByRole("figure");
    expect(card).toHaveTextContent("“game does not start 99% hang”");
    for (const detail of [
      "Google Play",
      "17.456.261206",
      "11 Dec",
      "High",
      "Verified",
      "play:123",
    ])
      expect(card).toHaveTextContent(detail);
  });

  it("never calls a quote verified when it wasn't found in the review", () => {
    render(<QuoteCard evidence={{ ...evidence, verified: false }} />);
    expect(screen.getByText("Not found in review")).toBeInTheDocument();
    expect(screen.queryByText("Verified")).not.toBeInTheDocument();
  });

  it("shows no verification badge on a plain review", () => {
    render(<QuoteCard evidence={{ ...evidence, verified: undefined }} />);
    expect(screen.queryByText("Verified")).not.toBeInTheDocument();
    expect(screen.queryByText("Not found in review")).not.toBeInTheDocument();
  });
});
