import Link from "next/link";

import { SearchBox } from "./search-box";

export type Crumb = { label: string; href?: string };

/**
 * Breadcrumb and site search above each page. The search box is desktop
 * only (as in Figma); on mobile the breadcrumb shows only below top level.
 */
export function TopBar({
  crumbs,
  children,
}: {
  crumbs: Crumb[];
  children?: React.ReactNode;
}) {
  const all: Crumb[] = [{ label: "Dashboard", href: "/" }, ...crumbs];
  return (
    <div className="mb-4 flex min-h-12 items-center gap-4 lg:mb-6">
      <nav
        aria-label="Breadcrumb"
        className={crumbs.length < 2 ? "hidden lg:block" : ""}
      >
        <ol className="flex flex-wrap items-center text-ui lg:text-body">
          {all.map((crumb, index) => {
            const last = index === all.length - 1;
            return (
              <li
                key={crumb.label}
                className={`flex items-center ${index === 0 ? "max-lg:hidden" : ""}`}
              >
                {index > 0 && (
                  <span
                    aria-hidden="true"
                    className={`px-1.5 text-muted ${index === 1 ? "max-lg:hidden" : ""}`}
                  >
                    /
                  </span>
                )}
                {last ? (
                  <span aria-current="page" className="text-text">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href ?? "/"}
                    className={
                      index === 0
                        ? "text-muted hover:text-text"
                        : "text-accent hover:underline lg:text-text"
                    }
                  >
                    {crumb.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <div className="ml-auto hidden items-center gap-3 lg:flex">
        {children}
        <SearchBox />
      </div>
    </div>
  );
}
