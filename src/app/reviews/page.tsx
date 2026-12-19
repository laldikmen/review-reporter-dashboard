// Rendering: static for now. Phase 4 makes it server-rendered per request
// (SSR), because results will depend on the search and filters in the URL.
import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/layout/page-placeholder";

export const metadata: Metadata = { title: "Reviews" };

export default function ReviewsPage() {
  return <PagePlaceholder title="Reviews" />;
}
