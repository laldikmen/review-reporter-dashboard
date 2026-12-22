"use client";
// Client component only for the ⌘K / Ctrl+K shortcut. The search itself is a
// plain GET form to /reviews, so it also works before JavaScript loads.

import { Search } from "lucide-react";
import Form from "next/form";
import { useEffect, useRef } from "react";

export function SearchBox() {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    // next/form: a normal <form>, but Next.js navigates without a full reload.
    <Form
      action="/reviews"
      role="search"
      className="flex h-12 w-80 items-center gap-3 rounded-pill border border-line bg-panel pr-2 pl-4 focus-within:border-accent focus-within:outline-1 focus-within:outline-accent xl:w-88"
    >
      <Search
        aria-hidden="true"
        className="size-4 shrink-0 text-muted"
        strokeWidth={1.8}
      />
      <label htmlFor="site-search" className="sr-only">
        Search reviews
      </label>
      <input
        ref={inputRef}
        id="site-search"
        name="q"
        type="search"
        placeholder="Search reviews"
        className="min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-muted"
      />
      <kbd
        aria-hidden="true"
        className="rounded-pill bg-card2 px-2.5 py-1 font-sans text-caption text-muted"
      >
        ⌘K
      </kbd>
    </Form>
  );
}
