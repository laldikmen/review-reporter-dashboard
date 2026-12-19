// Rendering: static (SSG), one page per app listed by generateStaticParams.
// Phase 4 switches this to ISR (revalidate) as the plan describes.
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PagePlaceholder } from "@/components/layout/page-placeholder";
import { loadApps } from "@/lib/data";

type Props = { params: Promise<{ app: string }> };

/** Builds /apps/clash-royale, /apps/duolingo and /apps/revolut at build time. */
export async function generateStaticParams() {
  const apps = await loadApps();
  return apps.map((app) => ({ app: app.id }));
}

/** Any other app id is a 404 instead of being rendered on demand. */
export const dynamicParams = false;

async function findApp(id: string) {
  const apps = await loadApps();
  return apps.find((app) => app.id === id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const app = await findApp((await params).app);
  return { title: app?.name ?? "App not found" };
}

export default async function AppPage({ params }: Props) {
  const app = await findApp((await params).app);
  if (!app) notFound();
  return <PagePlaceholder title={app.name} />;
}
