// Rendering: static (SSG). One fixed list of apps from apps.json.
import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/layout/page-placeholder";

export const metadata: Metadata = { title: "Apps" };

export default function AppsPage() {
  return <PagePlaceholder title="Apps" />;
}
