// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { navFixture } from "@/test/fixtures";

import { MenuNav, SidebarNav } from "./nav-links";

// Replace Next's router hook so each test can choose the current URL.
const navigation = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));

/** aria-current of every link in the nav, keyed by href (null = not current). */
function currentState() {
  const nav = screen.getByRole("navigation", { name: "Main" });
  return Object.fromEntries(
    within(nav)
      .getAllByRole("link")
      .map((link) => [
        link.getAttribute("href"),
        link.getAttribute("aria-current"),
      ]),
  );
}

describe.each([
  // On an app page, the sidebar marks "Apps" as the current section; the
  // mobile menu, which lists apps on their own, does not.
  ["sidebar", () => <SidebarNav nav={navFixture} />, "true"],
  [
    "mobile menu",
    () => <MenuNav nav={navFixture} onNavigate={() => {}} />,
    null,
  ],
])("%s: active link", (_, renderNav, appsSection) => {
  beforeEach(() => {
    navigation.pathname = "/";
  });

  it("marks only Overview on the home page", () => {
    render(renderNav());
    expect(currentState()).toEqual({
      "/": "page",
      "/reports": null,
      "/apps": null,
      "/reviews": null,
      "/apps/clash-royale": null,
      "/apps/duolingo": null,
      "/apps/revolut": null,
    });
  });

  it("marks Reports as the current section on a single report", () => {
    navigation.pathname = "/reports/2026-12-14";
    render(renderNav());
    expect(currentState()).toMatchObject({ "/": null, "/reports": "true" });
  });

  it("marks the app as the current page on an app page", () => {
    navigation.pathname = "/apps/revolut";
    render(renderNav());
    expect(currentState()).toMatchObject({
      "/apps": appsSection,
      "/apps/revolut": "page",
      "/apps/duolingo": null,
    });
  });

  it("links every app to its page", () => {
    render(renderNav());
    expect(screen.getByRole("link", { name: /Clash Royale/ })).toHaveAttribute(
      "href",
      "/apps/clash-royale",
    );
  });
});

describe("sidebar", () => {
  it("shows the report count with a readable label", () => {
    navigation.pathname = "/";
    render(<SidebarNav nav={navFixture} />);
    expect(
      screen.getByRole("link", { name: "Reports (4 reports)" }),
    ).toBeInTheDocument();
  });
});
