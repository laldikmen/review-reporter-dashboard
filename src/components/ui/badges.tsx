import { Check, Circle, Star, TriangleAlert } from "lucide-react";

import type { Severity } from "@/lib/schemas";

const TONES = {
  high: "bg-high-bg text-high-fg",
  medium: "bg-medium-bg text-medium-fg",
  low: "bg-low-bg text-low-fg",
  verified: "bg-verified-bg text-verified-fg",
  neutral: "bg-card2 text-text",
  accent: "border border-accent/50 bg-accent/15 text-text",
} as const;
export type Tone = keyof typeof TONES;

const SIZES = {
  sm: "h-6 gap-1 px-2 text-caption",
  md: "h-8 gap-1.5 px-3 text-ui",
} as const;

/** Rounded label. Status pills always carry an icon and a word, never color alone. */
export function Pill({
  tone = "neutral",
  size = "sm",
  className = "",
  children,
}: {
  tone?: Tone;
  size?: keyof typeof SIZES;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-pill font-medium whitespace-nowrap ${TONES[tone]} ${SIZES[size]} ${className}`}
    >
      {children}
    </span>
  );
}

const icon = "size-3.5 shrink-0";

/** High (warning sign), Medium (filled dot), Low (hollow dot). */
export function SeverityBadge({
  severity,
  size,
}: {
  severity: Severity;
  size?: "sm" | "md";
}) {
  return (
    <Pill tone={severity} size={size}>
      {severity === "high" && (
        <TriangleAlert aria-hidden="true" className={icon} strokeWidth={2} />
      )}
      {severity === "medium" && (
        <span aria-hidden="true" className="size-2.5 rounded-pill bg-current" />
      )}
      {severity === "low" && (
        <Circle aria-hidden="true" className="size-3" strokeWidth={2.4} />
      )}
      <span>
        {severity === "high"
          ? "High"
          : severity === "medium"
            ? "Medium"
            : "Low"}
        <span className="sr-only"> severity</span>
      </span>
    </Pill>
  );
}

/** Shown when the quote was found word for word in the cited review. */
export function VerifiedBadge({
  children = "Verified",
  size,
}: {
  children?: React.ReactNode;
  size?: "sm" | "md";
}) {
  return (
    <Pill tone="verified" size={size}>
      <Check aria-hidden="true" className={icon} strokeWidth={2.2} />
      {children}
    </Pill>
  );
}

/** Category names are shown as written in the data, in monospace. */
export function CategoryChip({
  category,
  className = "",
}: {
  category: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex h-7 items-center rounded-pill bg-card2 px-3 font-mono text-ui text-text ${className}`}
    >
      {category}
    </span>
  );
}

/** Yellow star and the rating; screen readers hear "Rated 1 of 5". */
export function Rating({
  value,
  className = "",
}: {
  value: number;
  className?: string;
}) {
  // Averages keep two decimals (3.60, not 3.6); star ratings are whole.
  const shown = Number.isInteger(value) ? String(value) : value.toFixed(2);
  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold text-text ${className}`}
    >
      <Star
        aria-hidden="true"
        className="size-3.5 text-medium-fg"
        fill="currentColor"
        strokeWidth={0}
      />
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">Rated {shown} of 5</span>
    </span>
  );
}
