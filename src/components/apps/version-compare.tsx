"use client";
// Client component: the store switch (Google Play / App Store) changes which
// version comparison is shown. Both stores' data come in as props, already
// built into the page, so switching needs no request.

import { useState } from "react";

import { Pill, VerifiedBadge } from "@/components/ui/badges";
import { Change } from "@/components/ui/change";
import { DataTable } from "@/components/ui/data-table";
import { formatCount, storeLabel } from "@/lib/format";
import type { Releases } from "@/lib/schemas";

type StoreRelease = Releases["stores"][number];
type Row = StoreRelease["categories"][number];

/** Opens on the store with an alert, else one that has two versions to compare. */
function defaultStore(
  stores: StoreRelease[],
): StoreRelease["store"] | undefined {
  return (
    stores.find((s) => s.categories.some((c) => c.is_alert)) ??
    stores.find((s) => s.previous !== null) ??
    stores[0]
  )?.store;
}

export function VersionCompare({
  stores,
  problemCategories,
}: {
  stores: StoreRelease[];
  /** Category names that count as problems (arrows and colors). */
  problemCategories: string[];
}) {
  const [selected, setSelected] = useState(() => defaultStore(stores));
  const current = stores.find((s) => s.store === selected);
  const problems = new Set(problemCategories);

  if (!current) {
    return (
      <p className="mt-4 text-body text-muted">
        No versions with enough reviews yet.
      </p>
    );
  }
  const alerts = current.categories.filter((c) => c.is_alert);
  const categoryCell = (row: Row) => (
    <>
      {row.category}
      {row.is_alert && (
        <Pill tone="high" className="ml-2 font-sans">
          Alert
        </Pill>
      )}
    </>
  );
  const changeCell = (row: Row) =>
    row.previous_pct === undefined ? (
      <span className="text-muted">–</span>
    ) : (
      <Change
        pts={row.newest_pct - row.previous_pct}
        problem={problems.has(row.category)}
      />
    );
  const rows = [...current.categories].sort(
    (a, b) => b.newest_pct - a.newest_pct,
  );

  return (
    <>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
        <p className="text-ui text-muted">
          {storeLabel(current.store)} · {current.newest.version} (
          {formatCount(current.newest.reviews)} reviews)
          {current.previous
            ? ` vs ${current.previous.version} (${formatCount(current.previous.reviews)})`
            : " · no earlier version to compare"}
        </p>
        {stores.length > 1 && (
          <div
            role="group"
            aria-label="Store"
            className="flex rounded-pill border border-line bg-panel p-1"
          >
            {stores.map((s) => (
              <button
                key={s.store}
                type="button"
                aria-pressed={s.store === selected}
                onClick={() => setSelected(s.store)}
                className={`h-9 rounded-pill px-3 text-ui font-semibold ${
                  s.store === selected
                    ? "border border-line2 bg-card2 text-text"
                    : "text-muted hover:text-text"
                }`}
              >
                {storeLabel(s.store)}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 overflow-hidden rounded-quote border border-line">
        <DataTable
          dense
          caption={`Share of reviews per category on ${current.newest.version}${
            current.previous ? ` and ${current.previous.version}` : ""
          }`}
          rows={rows}
          rowKey={(row) => row.category}
          columns={[
            {
              header: "Category",
              rowHeader: true,
              className: "font-mono text-ui text-text",
              cell: categoryCell,
            },
            {
              header: "Newest",
              align: "right",
              className: "text-text",
              cell: (row) => `${row.newest_pct}%`,
            },
            {
              header: "Previous",
              align: "right",
              className: "text-muted",
              cell: (row) =>
                row.previous_pct === undefined ? "–" : `${row.previous_pct}%`,
            },
            { header: "Change", align: "right", cell: changeCell },
          ]}
          // Phones: one small card per category, as in the mobile design.
          mobileRow={(row) => (
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-mono text-ui text-text">
                  {categoryCell(row)}
                </p>
                <p className="mt-1 text-ui text-muted tabular-nums">
                  {row.newest_pct}%
                  {row.previous_pct !== undefined && ` vs ${row.previous_pct}%`}
                </p>
              </div>
              <span className="shrink-0 text-body tabular-nums">
                {changeCell(row)}
              </span>
            </div>
          )}
        />
      </div>

      <div className="mt-4 flex items-start gap-3 text-ui text-muted">
        {current.previous === null ? (
          <p>
            Only one {storeLabel(current.store)} version has enough reviews, so
            there is nothing to test yet.
          </p>
        ) : alerts.length > 0 ? (
          <>
            <Pill tone="high" size="md">
              {alerts.length} alert{alerts.length === 1 ? "" : "s"}
            </Pill>
            <p>
              {alerts
                .map((a) => `${a.category} rose significantly (${a.p_text})`)
                .join("; ")}
              . Fisher exact test, Holm-corrected.
            </p>
          </>
        ) : (
          <>
            <VerifiedBadge size="md">No alert</VerifiedBadge>
            <p>
              No problem category rose significantly (Fisher exact test,
              Holm-corrected).
            </p>
          </>
        )}
      </div>
    </>
  );
}
