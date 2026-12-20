import type { LucideIcon } from "lucide-react";

/** Centered card for "nothing here" and error states. */
export function StateCard({
  icon: Icon,
  tone = "accent",
  title,
  headingLevel = 2,
  children,
  actions,
}: {
  icon?: LucideIcon;
  tone?: "accent" | "high";
  title: React.ReactNode;
  headingLevel?: 1 | 2;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <section className="flex flex-col items-center rounded-card border border-line bg-card px-6 py-12 text-center lg:py-20">
      {Icon && (
        <span
          className={`mb-6 grid size-20 place-items-center rounded-card border ${
            tone === "high"
              ? "border-alert-line bg-alert-bg text-high-fg"
              : "border-line2 bg-card2 text-accent"
          }`}
        >
          <Icon aria-hidden="true" className="size-9" strokeWidth={1.8} />
        </span>
      )}
      <Heading className="text-section font-semibold text-text">
        {title}
      </Heading>
      {children && (
        <div className="mt-3 max-w-xl text-body text-muted">{children}</div>
      )}
      {actions && (
        <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          {actions}
        </div>
      )}
    </section>
  );
}
