/**
 * Builds the NavModel from data/. Server only (it reads files), so client
 * components get the result as props instead of importing this.
 */
import { loadApps, loadMeta, loadWeeks } from "./data";
import { formatDate } from "./format";
import {
  appInitials,
  isPipelineHealthy,
  modelLabel,
  PIPELINE_SCHEDULE,
  type NavModel,
} from "./nav";

export async function loadNavModel(): Promise<NavModel> {
  const [meta, apps, weeks] = await Promise.all([
    loadMeta(),
    loadApps(),
    loadWeeks(),
  ]);
  return {
    reportCount: weeks.length,
    apps: apps.map((app) => ({
      id: app.id,
      name: app.name,
      initials: appInitials(app.name),
    })),
    pipeline: {
      healthy: isPipelineHealthy(meta.as_of, meta.exported_at),
      dataThrough: formatDate(meta.as_of),
      labels: `${modelLabel(meta.label_model)} · prompt ${meta.prompt_version}`,
      nextRun: PIPELINE_SCHEDULE,
    },
  };
}
