// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ErrorState } from "./error-state";

const router = { refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

describe("ErrorState", () => {
  it("shows the error ID, takes focus, and retries from the server", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();
    const reset = vi.fn();
    const error = Object.assign(new Error("secret details"), {
      digest: "199249696",
    });
    render(
      <ErrorState error={error} reset={reset} title="Couldn't load reviews">
        Your filters are still in the address bar.
      </ErrorState>,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Couldn't load reviews",
    );
    expect(screen.getByText("199249696")).toBeInTheDocument();
    // The message itself is for the logs, not the page.
    expect(screen.queryByText(/secret details/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1 }).closest("[tabindex='-1']"),
    ).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(router.refresh).toHaveBeenCalled();
    expect(reset).toHaveBeenCalled();
    expect(
      screen.getByRole("link", { name: "Go to overview" }),
    ).toHaveAttribute("href", "/");
  });
});
