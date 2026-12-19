// Rendering: static (SSG). The list of reports changes only when a new one is exported.
import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/layout/page-placeholder";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return <PagePlaceholder title="Reports" />;
}
