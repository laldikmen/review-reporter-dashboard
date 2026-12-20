import { ArrowRight } from "lucide-react";
import Link from "next/link";

const VARIANTS = {
  primary: "bg-accent font-semibold text-accent-ink hover:bg-tile-purple",
  secondary:
    "border border-line2 bg-card2 font-semibold text-text hover:bg-card",
  danger:
    "border border-alert-line bg-high-bg font-semibold text-text hover:bg-alert-bg",
} as const;

const SIZES = {
  sm: "h-9 gap-1.5 px-4 text-ui",
  md: "h-11 gap-2 px-5 text-body",
} as const;

export const buttonClass = (
  variant: keyof typeof VARIANTS = "secondary",
  size: keyof typeof SIZES = "md",
) =>
  `inline-flex shrink-0 items-center justify-center rounded-pill whitespace-nowrap motion-safe:transition-colors ${VARIANTS[variant]} ${SIZES[size]}`;

/** A link styled as a pill button (navigation is a link, not a <button>). */
export function ButtonLink({
  href,
  variant,
  size,
  arrow = false,
  className = "",
  children,
}: {
  href: string;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  arrow?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={`${buttonClass(variant, size)} ${className}`}>
      {children}
      {arrow && (
        <ArrowRight aria-hidden="true" className="size-4" strokeWidth={2} />
      )}
    </Link>
  );
}
