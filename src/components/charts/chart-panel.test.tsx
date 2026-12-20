// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ChartPanel, Legend } from "./chart-panel";

describe("ChartPanel", () => {
  it("swaps the chart for the table and back, keeping focus on the switch", async () => {
    const user = userEvent.setup();
    render(
      <ChartPanel
        headingId="h"
        heading="Reviews by category"
        legend={<Legend items={[{ label: "problem", color: "#a78bfa" }]} />}
        chart={<p>the chart</p>}
        table={<p>the table</p>}
      />,
    );

    expect(
      screen.getByRole("region", { name: "Reviews by category" }),
    ).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: "Table view" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("the chart")).toBeInTheDocument();
    expect(screen.getByText("problem")).toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(toggle).toHaveFocus();
    expect(screen.getByText("the table")).toBeInTheDocument();
    expect(screen.queryByText("the chart")).not.toBeInTheDocument();
    // The legend describes the chart's colors, so it goes with the chart.
    expect(screen.queryByText("problem")).not.toBeInTheDocument();

    await user.click(toggle);
    expect(screen.getByText("the chart")).toBeInTheDocument();
  });
});
