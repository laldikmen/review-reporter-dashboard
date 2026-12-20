import { TriangleAlert } from "lucide-react";

import { storeLabel } from "@/lib/format";
import type { ReportAlert } from "@/lib/schemas";

import { ButtonLink } from "./button-link";

/** A release alert from a report: a problem category grew on a new version. */
export function AlertBanner({
  alert,
  appName,
  id,
}: {
  alert: ReportAlert;
  appName: string;
  id?: string;
}) {
  const test = alert.p_text ? ` (${alert.p_text})` : "";
  return (
    <section
      id={id}
      aria-label="Release alert"
      className="flex flex-col gap-4 rounded-card border border-alert-line bg-alert-bg p-4 sm:flex-row sm:items-center lg:p-5"
    >
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-pill bg-high-bg text-high-fg">
          <TriangleAlert
            aria-hidden="true"
            className="size-6"
            strokeWidth={1.8}
          />
        </span>
        <div className="min-w-0">
          <h2 className="text-body font-semibold text-text">
            Release alert · {appName}
            <span className="max-sm:hidden">
              {" "}
              ({storeLabel(alert.store)})
            </span>{" "}
            {alert.new_version}
          </h2>
          {/* Phones get the short form, as in the Figma mobile frame. */}
          <p className="text-ui text-high-fg sm:hidden">
            {alert.category} {alert.old_pct}% → {alert.new_pct}%, +
            {alert.change_pts} pts{test}
          </p>
          <p className="text-ui text-high-fg max-sm:hidden">
            {alert.category}: {alert.new_pct}% of {alert.new_version} reviews (
            {alert.k_new} of {alert.n_new}) vs {alert.old_pct}% of{" "}
            {alert.old_version} ({alert.k_old} of {alert.n_old}), +
            {alert.change_pts} pts{test}
          </p>
        </div>
      </div>
      <ButtonLink href={`/apps/${alert.app}`} variant="danger" size="sm" arrow>
        Compare versions
      </ButtonLink>
    </section>
  );
}
