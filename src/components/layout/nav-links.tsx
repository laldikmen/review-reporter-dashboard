"use client";
// Client component: it needs usePathname() to know which link is current.

import {
  ChevronRight,
  FileText,
  House,
  LayoutGrid,
  Search,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ariaCurrent, type NavModel } from "@/lib/nav";

import { AppAvatar } from "./logo";

type MainLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Also current on pages below it (a single report counts as "Reports"). */
  matchNested?: boolean;
};

const OVERVIEW: MainLink = { href: "/", label: "Overview", icon: House };
const REPORTS: MainLink = {
  href: "/reports",
  label: "Reports",
  icon: FileText,
  matchNested: true,
};
const APPS: MainLink = { href: "/apps", label: "Apps", icon: LayoutGrid };
// In the sidebar, "Apps" stays highlighted on an app page (the app link is
// bold below it), as in the Figma app frame. The mobile menu lists apps
// separately, so there only the app row is highlighted.
const APPS_SECTION: MainLink = { ...APPS, matchNested: true };
const REVIEWS: MainLink = { href: "/reviews", label: "Reviews", icon: Search };

/** Pill styles shared by every nav link: highlighted when current. */
function pill(current: string | undefined) {
  return current
    ? "border-line2 bg-card2 font-medium text-text"
    : "border-transparent text-muted hover:bg-card hover:text-text";
}

const linkBase =
  "flex items-center rounded-pill border motion-safe:transition-colors";

// ---------------------------------------------------------------------------
// Desktop sidebar
// ---------------------------------------------------------------------------

export function SidebarNav({ nav }: { nav: NavModel }) {
  const pathname = usePathname();

  function mainLink(link: MainLink, badge?: number) {
    const current = ariaCurrent(pathname, link.href, link.matchNested);
    const Icon = link.icon;
    return (
      <Link
        href={link.href}
        aria-current={current}
        className={`${linkBase} h-11 gap-3 px-3.5 text-body ${pill(current)}`}
      >
        <Icon
          aria-hidden="true"
          className="size-5 shrink-0"
          strokeWidth={1.8}
        />
        {link.label}
        {/* The space keeps the screen-reader name "Reports (4 reports)". */}
        {badge !== undefined && " "}
        {badge !== undefined && (
          <span className="ml-auto grid size-6 place-items-center rounded-pill bg-card2 text-caption text-muted">
            <span aria-hidden="true">{badge}</span>
            <span className="sr-only">({badge} reports)</span>
          </span>
        )}
      </Link>
    );
  }

  return (
    <nav aria-label="Main">
      <p
        aria-hidden="true"
        className="px-3.5 text-caption tracking-wider text-muted uppercase"
      >
        Menu
      </p>
      <ul className="mt-3 flex flex-col gap-1">
        <li>{mainLink(OVERVIEW)}</li>
        <li>{mainLink(REPORTS, nav.reportCount)}</li>
        <li>
          {mainLink(APPS_SECTION)}
          <ul className="mt-0.5 -mb-0.5 flex flex-col">
            {nav.apps.map((app) => {
              const href = `/apps/${app.id}`;
              const current = ariaCurrent(pathname, href);
              return (
                <li key={app.id}>
                  <Link
                    href={href}
                    aria-current={current}
                    className={`${linkBase} h-10 border-transparent pr-3.5 pl-11.5 text-ui ${
                      current
                        ? "font-semibold text-text"
                        : "text-muted hover:text-text"
                    }`}
                  >
                    {app.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </li>
        <li>{mainLink(REVIEWS)}</li>
      </ul>
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Mobile menu (inside the menu dialog)
// ---------------------------------------------------------------------------

export function MenuNav({
  nav,
  onNavigate,
}: {
  nav: NavModel;
  onNavigate: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main">
      <ul className="flex flex-col gap-1.5">
        {[OVERVIEW, REPORTS, APPS, REVIEWS].map((link) => {
          const current = ariaCurrent(pathname, link.href, link.matchNested);
          const Icon = link.icon;
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={current}
                onClick={onNavigate}
                className={`${linkBase} h-14 gap-2 px-5 text-card-title ${pill(current)}`}
              >
                <Icon
                  aria-hidden="true"
                  className="size-6 shrink-0"
                  strokeWidth={1.8}
                />
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>

      <h2
        id="menu-apps-heading"
        className="mt-6 px-3.5 text-caption tracking-wider text-muted uppercase"
      >
        Apps
      </h2>
      <ul
        aria-labelledby="menu-apps-heading"
        className="mt-3 flex flex-col gap-0.5"
      >
        {nav.apps.map((app) => {
          const href = `/apps/${app.id}`;
          const current = ariaCurrent(pathname, href);
          return (
            <li key={app.id}>
              <Link
                href={href}
                aria-current={current}
                onClick={onNavigate}
                className={`${linkBase} h-14 gap-3 px-3.5 text-card-title ${pill(current)}`}
              >
                <AppAvatar initials={app.initials} />
                {app.name}
                <ChevronRight
                  aria-hidden="true"
                  className="ml-auto size-5 text-muted"
                  strokeWidth={1.8}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
