"use client";
// Shared behaviour of the modal dialogs (mobile menu, mobile filter sheet).

import { useCallback, useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Same breakpoint as Tailwind's lg: where the phone-only dialogs are hidden. */
const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * While `open`:
 * - focus moves to `initialFocusRef`;
 * - Tab and Shift+Tab stay inside `dialogRef`;
 * - Escape closes, and focus goes back to `triggerRef`;
 * - the page behind doesn't scroll;
 * - growing the window to desktop width closes it (the dialog is phone only).
 *
 * Returns `closeAndRestoreFocus`, for close buttons.
 */
export function useModalDialog({
  open,
  setOpen,
  dialogRef,
  initialFocusRef,
  triggerRef,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  dialogRef: RefObject<HTMLElement | null>;
  initialFocusRef: RefObject<HTMLElement | null>;
  triggerRef: RefObject<HTMLElement | null>;
}) {
  /** Set when closing should return focus to the trigger button. */
  const restoreFocus = useRef(false);

  const closeAndRestoreFocus = useCallback(() => {
    restoreFocus.current = true;
    setOpen(false);
  }, [setOpen]);

  // After closing with Escape or a close button, focus the trigger again.
  useEffect(() => {
    if (!open && restoreFocus.current) {
      restoreFocus.current = false;
      triggerRef.current?.focus();
    }
  }, [open, triggerRef]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    initialFocusRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeAndRestoreFocus();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;

      // Move focus ourselves on every Tab, wrapping at both ends. Leaving it
      // to the browser isn't enough: Safari skips links by default, so focus
      // would leave the dialog before it ever reached the last link.
      event.preventDefault();
      const items = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((item) => item.checkVisibility?.() ?? true);
      if (items.length === 0) return;
      const index = items.indexOf(document.activeElement as HTMLElement);
      const next = event.shiftKey
        ? index <= 0
          ? items.length - 1
          : index - 1
        : (index + 1) % items.length;
      items[next]?.focus();
    }

    // At desktop width the dialog is hidden by CSS, so close it too
    // (otherwise the page would stay scroll-locked).
    const desktop = window.matchMedia?.(DESKTOP_QUERY);
    function onDesktop(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false);
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    desktop?.addEventListener("change", onDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      desktop?.removeEventListener("change", onDesktop);
    };
  }, [open, setOpen, dialogRef, initialFocusRef, closeAndRestoreFocus]);

  return closeAndRestoreFocus;
}
