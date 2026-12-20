import { ArrowUpRight, type LucideIcon } from "lucide-react";
import Link from "next/link";

// Full class names (not built from strings) so Tailwind can find them.
const TILE_BG = {
  yellow: "bg-tile-yellow",
  orange: "bg-tile-orange",
  purple: "bg-tile-purple",
  green: "bg-tile-green",
  blue: "bg-tile-blue",
} as const;
type TileColor = keyof typeof TILE_BG;

/**
 * Pastel KPI tile (Overview only). Colors are decoration, never status, and
 * text on them is always the dark ink.
 */
export function KpiTile({
  color,
  label,
  shortLabel,
  value,
  icon: Icon,
  href,
  linkLabel,
  className = "",
  valueClassName = "text-[2.25rem] leading-[2.75rem] lg:text-kpi",
  children,
}: {
  color: TileColor;
  label: string;
  /** Shorter heading for phones ("Reviews" for "Reviews this week"). */
  shortLabel?: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  href?: string;
  /** Accessible name of the arrow link, e.g. "See 1–2 star reviews". */
  linkLabel?: string;
  className?: string;
  /** Font size of the value (the icon scales with it). */
  valueClassName?: string;
  children?: React.ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className={`relative flex flex-col rounded-tile p-4 text-accent-ink lg:p-6 ${TILE_BG[color]} ${className}`}
    >
      <h2 className="text-ui font-semibold tracking-wider uppercase lg:pr-12">
        {shortLabel ? (
          <>
            <span className="lg:hidden">{shortLabel}</span>
            <span className="max-lg:hidden">{label}</span>
          </>
        ) : (
          label
        )}
      </h2>
      {/* The arrow link is desktop only, as in Figma: phones get the menu. */}
      {href && linkLabel && (
        <Link
          href={href}
          aria-label={linkLabel}
          className="absolute top-4 right-4 hidden size-11 place-items-center rounded-pill bg-white/45 hover:bg-white/70 lg:grid"
        >
          <ArrowUpRight aria-hidden="true" className="size-5" strokeWidth={2} />
        </Link>
      )}
      <p
        className={`mt-3 flex items-center gap-[0.25em] font-semibold ${valueClassName}`}
      >
        {/* Sized in em, so it follows the value's font size. */}
        {Icon && (
          <Icon
            aria-hidden="true"
            className="hidden size-[0.7em] shrink-0 lg:block"
            strokeWidth={1.8}
          />
        )}
        <span className="min-w-0 [overflow-wrap:anywhere]">{value}</span>
      </p>
      {children}
    </section>
  );
}

const ICON_BG = TILE_BG;

/** Dark KPI card with a small colored icon (app pages). */
export function KpiCard({
  label,
  value,
  icon: Icon,
  color,
  children,
}: {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  color: TileColor;
  children?: React.ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className="flex flex-col rounded-card border border-line bg-card p-5 lg:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 text-ui [overflow-wrap:anywhere] text-muted">
          {label}
        </h2>
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-pill text-accent-ink ${ICON_BG[color]}`}
        >
          <Icon aria-hidden="true" className="size-5" strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-2 text-[2.5rem] leading-[3rem] font-semibold text-text lg:text-kpi">
        {value}
      </p>
      {children}
    </section>
  );
}
