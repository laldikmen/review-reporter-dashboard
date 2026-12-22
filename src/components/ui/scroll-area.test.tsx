// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ScrollArea } from "./scroll-area";

// jsdom has no layout, so the widths are faked.
function fakeWidths(content: number, box: number) {
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(content);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(box);
}

describe("ScrollArea", () => {
  afterEach(() => vi.restoreAllMocks());

  it("is a named, focusable region while its content is too wide", () => {
    fakeWidths(896, 710);
    render(<ScrollArea label="Reviews table">wide</ScrollArea>);
    expect(
      screen.getByRole("region", { name: "Reviews table" }),
    ).toHaveAttribute("tabindex", "0");
  });

  it("adds no Tab stop when everything fits", () => {
    fakeWidths(700, 710);
    render(<ScrollArea label="Reviews table">fits</ScrollArea>);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(screen.getByText("fits")).not.toHaveAttribute("tabindex");
  });
});
