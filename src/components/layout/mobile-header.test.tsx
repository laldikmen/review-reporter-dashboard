// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { navFixture } from "@/test/fixtures";

import { MobileHeader } from "./mobile-header";

// Replace Next's router hook so tests can simulate moving to another page.
const navigation = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));

function setup() {
  const user = userEvent.setup();
  const view = render(<MobileHeader nav={navFixture} />);
  const menuButton = screen.getByRole("button", { name: "Menu" });
  // The menu is whatever the button says it controls (aria-controls).
  const menu = () => {
    const element = document.getElementById(
      menuButton.getAttribute("aria-controls") ?? "",
    );
    if (!element) throw new Error("aria-controls does not point at an element");
    return element;
  };
  return { user, view, menuButton, menu };
}

describe("mobile menu", () => {
  beforeEach(() => {
    navigation.pathname = "/";
    document.body.style.overflow = "";
  });

  it("starts closed, and the button points at the menu it controls", () => {
    const { menuButton, menu } = setup();
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(menu()).not.toBeVisible();
  });

  it("opens as a modal dialog and moves focus into it", async () => {
    const { user, menuButton, menu } = setup();
    await user.click(menuButton);

    expect(menuButton).toHaveAttribute("aria-expanded", "true");
    expect(menu()).toBeVisible();
    expect(screen.getByRole("dialog", { name: "Menu" })).toBe(menu());
    expect(menu()).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveFocus();
  });

  it("keeps Tab and Shift+Tab inside the menu", async () => {
    const { user, menuButton, menu } = setup();
    await user.click(menuButton);
    const closeButton = within(menu()).getByRole("button", {
      name: "Close menu",
    });
    const lastLink = within(menu()).getByRole("link", { name: /Revolut/ });

    // Shift+Tab from the first item wraps to the last one ...
    await user.tab({ shift: true });
    expect(lastLink).toHaveFocus();
    // ... and Tab from the last item wraps back to the first.
    await user.tab();
    expect(closeButton).toHaveFocus();

    // Tabbing all the way through never leaves the menu.
    const focusable = within(menu()).getAllByRole("link").length + 1;
    for (let i = 0; i < focusable + 2; i++) {
      await user.tab();
      expect(menu()).toContainElement(document.activeElement as HTMLElement);
    }
  });

  it("moves Tab focus itself, for browsers that skip links (Safari)", async () => {
    const { user, menuButton, menu } = setup();
    await user.click(menuButton);
    const links = within(menu()).getAllByRole("link");
    const pressTab = () => {
      // fireEvent sends only the key press: nothing moves focus by default.
      const focused = document.activeElement!;
      return fireEvent.keyDown(focused, { key: "Tab" });
    };
    // false: the browser's own Tab behaviour was cancelled.
    expect(pressTab()).toBe(false);
    expect(links[0]).toHaveFocus();
    pressTab();
    expect(links[1]).toHaveFocus();
  });

  it("closes with Escape and puts focus back on the menu button", async () => {
    const { user, menuButton, menu } = setup();
    await user.click(menuButton);
    await user.keyboard("{Escape}");

    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(menu()).not.toBeVisible();
    expect(menuButton).toHaveFocus();
  });

  it("closes with the close button and puts focus back on the menu button", async () => {
    const { user, menuButton, menu } = setup();
    await user.click(menuButton);
    await user.click(screen.getByRole("button", { name: "Close menu" }));

    expect(menu()).not.toBeVisible();
    expect(menuButton).toHaveFocus();
  });

  it("can be used with the keyboard only", async () => {
    const { user, menuButton, menu } = setup();
    menuButton.focus();
    await user.keyboard("{Enter}");
    expect(menu()).toBeVisible();
    await user.keyboard("{Escape}");
    expect(menu()).not.toBeVisible();
  });

  it("stops the page behind it from scrolling while open", async () => {
    const { user, menuButton } = setup();
    expect(document.body.style.overflow).toBe("");
    await user.click(menuButton);
    expect(document.body.style.overflow).toBe("hidden");
    await user.keyboard("{Escape}");
    expect(document.body.style.overflow).toBe("");
  });

  it("closes when a link is followed", async () => {
    const { user, menuButton, menu } = setup();
    await user.click(menuButton);
    await user.click(within(menu()).getByRole("link", { name: "Reports" }));
    expect(menu()).not.toBeVisible();
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
  });

  it("closes when the page changes (e.g. the back button)", async () => {
    const { user, view, menuButton, menu } = setup();
    await user.click(menuButton);
    expect(menu()).toBeVisible();

    navigation.pathname = "/reviews";
    view.rerender(<MobileHeader nav={navFixture} />);
    expect(menu()).not.toBeVisible();
    expect(document.body.style.overflow).toBe("");
  });
});
