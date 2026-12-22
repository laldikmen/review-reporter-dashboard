"use client";
// Client component: only the browser knows if the content is wider than the box.

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A box that scrolls sideways when its content is too wide. While it can
 * scroll it is a named, focusable region, so the arrow keys work without a
 * mouse. When everything fits it adds no extra Tab stop.
 */
export function ScrollArea({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const measure = () => setScrolls(box.scrollWidth > box.clientWidth + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    return () => observer.disconnect();
  }, []);

  return (
    // relative: keeps absolutely positioned children (like sr-only text)
    // inside the scrolling box, so they can't widen the page.
    <div
      ref={ref}
      className={`relative overflow-x-auto ${className}`}
      {...(scrolls && { role: "region", "aria-label": label, tabIndex: 0 })}
    >
      {children}
    </div>
  );
}
