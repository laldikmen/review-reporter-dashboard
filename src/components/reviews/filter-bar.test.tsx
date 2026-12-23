// @vitest-environment jsdom
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FilterBar, type FilterOptions } from "./filter-bar";

// The bar navigates with Next's router; record where it goes instead.
const router = { push: vi.fn(), replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const options: FilterOptions = {
  apps: [
    { id: "clash-royale", name: "Clash Royale" },
    { id: "duolingo", name: "Duolingo" },
  ],
  categories: ["bug_crash", "monetization"],
  weeks: [{ value: "2026-12-07", label: "7–13 Dec" }],
};
const filters = {
  category: "bug_crash",
  sort: "severity",
  page: 3,
  pageSize: 10,
} as const;

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ total: 1234 })),
  );
});
afterEach(() => vi.unstubAllGlobals());

describe("FilterBar (desktop)", () => {
  it("writes a changed filter to the URL and goes back to page 1", async () => {
    const user = userEvent.setup();
    render(<FilterBar filters={filters} options={options} />);
    await user.selectOptions(screen.getByLabelText("App"), "duolingo");
    expect(router.push).toHaveBeenCalledWith(
      "/reviews?app=duolingo&category=bug_crash",
      {
        scroll: false,
      },
    );
  });

  it("searches once typing pauses, replacing the history entry", async () => {
    const user = userEvent.setup();
    render(<FilterBar filters={filters} options={options} />);
    await user.type(screen.getByLabelText("Search text"), "audio");
    expect(router.replace).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith(
        "/reviews?q=audio&category=bug_crash",
        {
          scroll: false,
        },
      ),
    );
    expect(router.replace).toHaveBeenCalledTimes(1);
  });

  it("keeps what was typed while an earlier search was loading", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <FilterBar filters={filters} options={options} />,
    );
    const field = screen.getByLabelText("Search text");
    await user.type(field, "crash");
    await waitFor(() => expect(router.replace).toHaveBeenCalledTimes(1));

    // The visitor types on, and only then the first search arrives.
    await user.type(field, "es");
    rerender(
      <FilterBar filters={{ ...filters, q: "crash" }} options={options} />,
    );
    expect(field).toHaveValue("crashes");
    await waitFor(() =>
      expect(router.replace).toHaveBeenLastCalledWith(
        "/reviews?q=crashes&category=bug_crash",
        { scroll: false },
      ),
    );
  });

  it("follows the URL when the search changes elsewhere", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <FilterBar filters={filters} options={options} />,
    );
    const field = screen.getByLabelText("Search text");
    const show = (q?: string) =>
      rerender(<FilterBar filters={{ ...filters, q }} options={options} />);

    await user.type(field, "audio");
    await waitFor(() => expect(router.replace).toHaveBeenCalledTimes(1));
    show("audio"); // our search arrived
    show(undefined); // its chip was removed
    expect(field).toHaveValue("");
    show("audio"); // forward button
    expect(field).toHaveValue("audio");
  });
});

describe("FilterSheet (phones)", () => {
  it("opens as a dialog, counts the draft, applies it and returns focus", async () => {
    const user = userEvent.setup();
    render(<FilterBar filters={filters} options={options} />);
    const trigger = screen.getByRole("button", { name: /Filters/ });
    expect(trigger).toHaveAccessibleName("Filters 1 active");

    await user.click(trigger);
    const sheet = screen.getByRole("dialog", { name: "Filters" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(
      within(sheet).getByRole("button", { name: "Close filters" }),
    ).toHaveFocus();

    await user.click(within(sheet).getByRole("button", { name: "Duolingo" }));
    expect(
      within(sheet).getByRole("button", { name: "Duolingo" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(fetch).toHaveBeenLastCalledWith(
      "/api/reviews?app=duolingo&category=bug_crash&pageSize=1",
      expect.anything(),
    );

    await user.click(
      await within(sheet).findByRole("button", { name: "Show 1,234 reviews" }),
    );
    expect(router.push).toHaveBeenCalledWith(
      "/reviews?app=duolingo&category=bug_crash",
      {
        scroll: false,
      },
    );
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("closes with Escape without applying the draft", async () => {
    const user = userEvent.setup();
    render(<FilterBar filters={filters} options={options} />);
    const trigger = screen.getByRole("button", { name: /Filters/ });
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Duolingo" }));
    await user.keyboard("{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
    expect(router.push).not.toHaveBeenCalled();
  });
});
