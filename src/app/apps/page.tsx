// Rendering: static (SSG). One fixed list of apps from apps.json, built once.
import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { TopBar } from "@/components/layout/top-bar";
import { CategoryChip, Rating } from "@/components/ui/badges";
import { loadApps } from "@/lib/data";
import { formatCount, storeLabel } from "@/lib/format";
import { appInitials } from "@/lib/nav";

export const metadata: Metadata = {
  title: "Apps",
  description:
    "The apps whose store reviews are tracked, with last week's numbers.",
};

export default async function AppsPage() {
  const apps = await loadApps();
  return (
    <>
      <TopBar crumbs={[{ label: "Apps" }]} />
      <h1 className="text-title font-semibold text-text lg:text-[2.75rem] lg:leading-[3.25rem]">
        Apps
      </h1>
      <p className="mt-1 mb-6 text-body text-muted lg:text-card-title">
        {apps.length} apps · numbers from the last 7 days of reviews
      </p>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {apps.map((app) => {
          const week = app.last_7_days;
          return (
            <li
              key={app.id}
              className="relative flex flex-col rounded-card border border-line bg-card p-5 hover:border-line2 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent lg:p-6"
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-12 shrink-0 place-items-center rounded-input border border-line2 bg-card2 font-semibold text-text"
                >
                  {appInitials(app.name)}
                </span>
                <div className="min-w-0">
                  <h2 className="text-card-title font-semibold text-text">
                    <Link
                      href={`/apps/${app.id}`}
                      className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none"
                    >
                      {app.name}
                    </Link>
                  </h2>
                  <p className="text-ui text-muted">
                    {formatCount(app.reviews)} reviews ·{" "}
                    {app.stores
                      .map((s) => storeLabel(s.store, true))
                      .join(" + ")}
                  </p>
                </div>
                <ArrowUpRight
                  aria-hidden="true"
                  className="ml-auto size-5 text-muted"
                  strokeWidth={1.8}
                />
              </div>
              <dl className="mt-5 grid grid-cols-3 gap-3 text-ui">
                <div>
                  <dt className="text-muted">This week</dt>
                  <dd className="mt-1 text-card-title font-semibold text-text tabular-nums">
                    {formatCount(week.reviews)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Avg rating</dt>
                  <dd className="mt-1 text-card-title">
                    <Rating value={week.avg_rating} />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">1–2 star</dt>
                  <dd className="mt-1 text-card-title font-semibold text-text tabular-nums">
                    {week.low_rating_share_pct}%
                  </dd>
                </div>
              </dl>
              <p className="mt-4 flex flex-wrap items-center gap-2 text-ui text-muted">
                Top problem{" "}
                <CategoryChip category={week.top_problem.category} />
                {week.top_problem.share_pct}%
              </p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
