import type { PipelineStatus } from "@/lib/nav";

/**
 * "Pipeline healthy" card at the bottom of the sidebar and the mobile menu.
 * The status is a word as well as a colored dot, so color is never the only signal.
 */
export function PipelineCard({
  status,
  variant,
}: {
  status: PipelineStatus;
  variant: "sidebar" | "menu";
}) {
  const sidebar = variant === "sidebar";
  return (
    <section
      aria-label="Pipeline status"
      className={
        sidebar
          ? "rounded-quote border border-line bg-card p-4"
          : "rounded-card border border-line bg-card px-5 py-4"
      }
    >
      <p
        className={`flex items-center gap-2 font-semibold text-text ${sidebar ? "text-ui" : "text-body"}`}
      >
        <span
          aria-hidden="true"
          className={`size-2 rounded-pill ${status.healthy ? "bg-verified-fg" : "bg-medium-fg"}`}
        />
        {status.healthy ? "Pipeline healthy" : "Report overdue"}
      </p>
      {sidebar ? (
        <p className="mt-2 text-caption text-muted">
          Data through {status.dataThrough}
          <br />
          Labels: {status.labels}
          <br />
          Next run {status.nextRun}
        </p>
      ) : (
        <p className="mt-1.5 text-caption text-muted">
          Data through {status.dataThrough} · Next run {status.nextRun}
        </p>
      )}
    </section>
  );
}
