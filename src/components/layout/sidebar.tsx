import type { NavModel } from "@/lib/nav";

import { Logo } from "./logo";
import { SidebarNav } from "./nav-links";
import { PipelineCard } from "./pipeline-card";

/**
 * Desktop sidebar (1024 px and wider). It stays in place while the page
 * scrolls. Below 1024 px it is display:none, which also hides it from
 * screen readers, and the MobileHeader takes over.
 */
export function Sidebar({ nav }: { nav: NavModel }) {
  return (
    <header className="sticky top-0 hidden h-dvh shrink-0 py-4 pl-4 lg:block">
      <div className="flex h-full w-62 flex-col overflow-y-auto rounded-card border border-line bg-panel px-3.5 pt-6 pb-5">
        <div className="px-2.5">
          <Logo />
        </div>
        <div className="mt-9">
          <SidebarNav nav={nav} />
        </div>
        <div className="mt-auto pt-6">
          <PipelineCard status={nav.pipeline} variant="sidebar" />
        </div>
      </div>
    </header>
  );
}
