/**
 * Grey placeholder shapes shown while a page loads. They match the final
 * layout so nothing jumps; the shimmer runs only when the visitor hasn't
 * asked for reduced motion.
 */
export function Skeleton({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      aria-hidden="true"
      style={style}
      className={`bg-card2 motion-safe:animate-shimmer ${className}`}
    />
  );
}

/** Wraps skeletons so screen readers hear "Loading…" once. */
export function LoadingRegion({
  label = "Loading…",
  className = "",
  children,
}: {
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
