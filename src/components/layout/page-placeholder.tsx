/** Temporary page body until Phase 4 builds the real pages. */
export function PagePlaceholder({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <h1 className="text-title font-semibold text-text">{title}</h1>
      <p className="mt-2 text-body text-muted">
        {children ?? "Content for this page comes next."}
      </p>
    </div>
  );
}
