// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ReportList, type ReportListItem } from "./report-list";

const report = (week: string, alerts: number, dropped = 0): ReportListItem => ({
  week,
  generated_at: `${week}T08:00:00+00:00`,
  headline: `Headline ${week}`,
  claims_kept: 5,
  claims_dropped: dropped,
  alerts,
  appCount: 3,
});

const reports = [report("2026-12-14", 1), report("2026-12-07", 0, 1)];

describe("ReportList", () => {
  it("links each card to its report and marks the latest", () => {
    render(<ReportList reports={reports}>header</ReportList>);
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/reports/2026-12-14",
      "/reports/2026-12-07",
    ]);
    const cards = screen.getAllByRole("listitem");
    expect(within(cards[0]!).getByText("Latest")).toBeInTheDocument();
    expect(within(cards[1]!).queryByText("Latest")).not.toBeInTheDocument();
    expect(
      within(cards[1]!).getByText("5 kept · 1 dropped"),
    ).toBeInTheDocument();
    expect(
      within(cards[1]!).getByText("No release alerts"),
    ).toBeInTheDocument();
  });

  it("filters to reports with release alerts, and back", async () => {
    const user = userEvent.setup();
    render(<ReportList reports={reports}>header</ReportList>);
    const all = screen.getByRole("button", { name: "All reports" });
    const withAlerts = screen.getByRole("button", {
      name: "With release alerts",
    });
    expect(all).toHaveAttribute("aria-pressed", "true");

    await user.click(withAlerts);
    expect(withAlerts).toHaveAttribute("aria-pressed", "true");
    expect(all).toHaveAttribute("aria-pressed", "false");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText("1 of 2 reports shown")).toBeInTheDocument();

    await user.click(all);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});
