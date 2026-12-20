import { formatPts } from "@/lib/format";

/**
 * A change in share, in percentage points. For problem categories an arrow
 * and color show direction (up = more complaints, red; down = fewer, green)
 * and screen readers hear "up 4 pts". Other categories (praise, ...) are
 * neither good nor bad news here, so they get a plain "+15 pts".
 */
export function Change({ pts, problem }: { pts: number; problem: boolean }) {
  if (pts === 0) return <span className="text-muted">0 pts</span>;
  if (!problem) {
    return (
      <span className="text-text">
        {pts > 0 ? "+" : "−"}
        {formatPts(pts)}
      </span>
    );
  }
  const up = pts > 0;
  return (
    <span
      className={`font-semibold whitespace-nowrap ${up ? "text-high-fg" : "text-verified-fg"}`}
    >
      <span aria-hidden="true">{up ? "▲" : "▼"} </span>
      <span className="sr-only">{up ? "up " : "down "}</span>
      {formatPts(pts)}
    </span>
  );
}
