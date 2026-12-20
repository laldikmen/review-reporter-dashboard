import { Check, Circle, TriangleAlert } from "lucide-react";

import { Pill } from "@/components/ui/badges";

/** "6 kept · 0 dropped": green when nothing was dropped, yellow otherwise. */
export function ClaimsChip({
  kept,
  dropped,
  long = false,
}: {
  kept: number;
  dropped: number;
  /** "6 claims kept" instead of "6 kept". */
  long?: boolean;
}) {
  const text = `${kept} ${long ? "claims " : ""}kept · ${dropped} dropped`;
  if (dropped === 0) {
    return (
      <Pill tone="verified">
        <Check aria-hidden="true" className="size-3.5" strokeWidth={2.2} />
        {text}
      </Pill>
    );
  }
  return (
    <Pill tone="medium">
      <span aria-hidden="true" className="size-2.5 rounded-pill bg-current" />
      {text}
    </Pill>
  );
}

/** "1 release alert" in red, or a quiet "No release alerts". */
export function AlertsChip({
  count,
  short = false,
}: {
  count: number;
  short?: boolean;
}) {
  if (count === 0) {
    return (
      <Pill tone="low">
        <Circle aria-hidden="true" className="size-3" strokeWidth={2.4} />
        No release alerts
      </Pill>
    );
  }
  const noun = short ? "alert" : "release alert";
  return (
    <Pill tone="high">
      <TriangleAlert aria-hidden="true" className="size-3.5" strokeWidth={2} />
      {count} {noun}
      {count === 1 ? "" : "s"}
    </Pill>
  );
}
