// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import type { Releases } from "@/lib/schemas";

import { VersionCompare } from "./version-compare";

const row = (
  category: string,
  newest: number,
  previous: number | undefined,
  alert = false,
) => ({
  category,
  newest_n: newest,
  newest_pct: newest,
  previous_n: previous ?? 0,
  ...(previous === undefined ? {} : { previous_pct: previous }),
  p_adjusted: alert ? 0.001 : null,
  p_text: alert ? "p < 0.001" : null,
  is_alert: alert,
});

const stores = [
  {
    store: "play",
    newest: { version: "6.108.3", reviews: 400 },
    previous: null,
    categories: [row("praise", 60, undefined)],
  },
  {
    store: "apple",
    newest: { version: "7.150.0", reviews: 300 },
    previous: { version: "7.149.2", reviews: 300 },
    categories: [row("bug_crash", 14, 4, true), row("praise", 43, 55)],
  },
] as unknown as Releases["stores"];

describe("VersionCompare", () => {
  it("opens on the store with an alert and explains it", () => {
    render(
      <VersionCompare stores={stores} problemCategories={["bug_crash"]} />,
    );
    expect(screen.getByRole("button", { name: "App Store" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen.getByText(/bug_crash rose significantly \(p < 0\.001\)/),
    ).toBeInTheDocument();
    // Problem category: arrow and "up"; praise: plain signed number.
    expect(screen.getByRole("row", { name: /bug_crash/ })).toHaveTextContent(
      "up 10 pts",
    );
    expect(screen.getByRole("row", { name: /praise/ })).toHaveTextContent(
      "−12 pts",
    );
  });

  it("switches store and says when there is nothing to compare", async () => {
    const user = userEvent.setup();
    render(
      <VersionCompare stores={stores} problemCategories={["bug_crash"]} />,
    );
    await user.click(screen.getByRole("button", { name: "Google Play" }));
    expect(
      screen.getByText(/no earlier version to compare/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Only one Google Play version/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/rose significantly/)).not.toBeInTheDocument();
  });
});
