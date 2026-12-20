"use client";
// Client component: the menu opens and closes, and manages keyboard focus.

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";

import { useModalDialog } from "@/components/ui/use-modal-dialog";
import type { NavModel } from "@/lib/nav";

import { Logo } from "./logo";
import { MenuNav } from "./nav-links";
import { PipelineCard } from "./pipeline-card";

const MENU_ID = "mobile-menu";

const roundButton =
  "grid size-11 shrink-0 place-items-center rounded-pill border border-line2 bg-card2 text-text hover:bg-card";

/**
 * Mobile top bar (below 1024 px) with a hamburger button that opens a
 * full-screen menu. The menu is a modal dialog:
 * - the button says whether it is open (aria-expanded) and which element it
 *   opens (aria-controls);
 * - opening moves focus into the menu, and Tab / Shift+Tab stay inside it;
 * - Escape or the close button closes it and puts focus back on the button;
 * - following a link closes it;
 * - the page behind it doesn't scroll while it is open.
 * (Focus, Escape and scroll lock come from useModalDialog.)
 */
export function MobileHeader({ nav }: { nav: NavModel }) {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close when the page changes (link click, back button). Comparing with the
  // previous path during render is React's recommended way to reset state
  // when a value changes, instead of an effect.
  const pathname = usePathname();
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  const closeAndRestoreFocus = useModalDialog({
    open,
    setOpen,
    dialogRef: menuRef,
    initialFocusRef: closeButtonRef,
    triggerRef: menuButtonRef,
  });

  return (
    <header className="flex items-center justify-between px-4 py-3 lg:hidden">
      <Logo />
      <button
        ref={menuButtonRef}
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls={MENU_ID}
        onClick={() => setOpen(true)}
        className={roundButton}
      >
        <Menu aria-hidden="true" className="size-6" strokeWidth={1.8} />
      </button>

      {/* Always in the DOM (so aria-controls points at something), hidden while closed. */}
      <div
        ref={menuRef}
        id={MENU_ID}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        hidden={!open}
        className="bg-glow fixed inset-0 z-50 overflow-y-auto px-4 pb-8 motion-safe:animate-menu-in lg:hidden"
      >
        <div className="flex items-center justify-between py-3">
          <Logo />
          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Close menu"
            onClick={closeAndRestoreFocus}
            className={roundButton}
          >
            <X aria-hidden="true" className="size-6" strokeWidth={1.8} />
          </button>
        </div>
        <div className="mt-3">
          <MenuNav nav={nav} onNavigate={() => setOpen(false)} />
        </div>
        <div className="mt-8">
          <PipelineCard status={nav.pipeline} variant="menu" />
        </div>
      </div>
    </header>
  );
}
