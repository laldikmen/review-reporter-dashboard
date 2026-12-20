"use client";
// Used by error.tsx files, which Next.js requires to be client components:
// they catch errors while the page is already running in the browser.

import { RotateCw, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

import { ButtonLink, buttonClass } from "./button-link";
import { StateCard } from "./empty-state";

export function ErrorState({
  error,
  reset,
  title,
  children,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const headingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Details go to the console (and the server log), never onto the page.
    console.error(error);
    // Move focus here so keyboard and screen reader users know what happened.
    headingRef.current?.focus();
  }, [error]);

  // "Try again": fetch the page from the server again, then re-render it.
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <div ref={headingRef} tabIndex={-1} className="outline-none lg:pt-10">
      <StateCard
        icon={TriangleAlert}
        tone="high"
        headingLevel={1}
        title={title}
        actions={
          <>
            <button
              type="button"
              onClick={retry}
              disabled={pending}
              className={`${buttonClass("primary")} disabled:opacity-60`}
            >
              <RotateCw
                aria-hidden="true"
                className={`size-4 ${pending ? "motion-safe:animate-spin" : ""}`}
                strokeWidth={2}
              />
              {pending ? "Trying again…" : "Try again"}
            </button>
            <ButtonLink href="/">Go to overview</ButtonLink>
          </>
        }
      >
        <p>{children}</p>
        {/* Next.js gives server errors a digest: the same ID appears in the server log. */}
        {error.digest && (
          <p className="mt-6 font-mono text-ui text-muted">
            Error ID <span className="select-all">{error.digest}</span>
          </p>
        )}
      </StateCard>
    </div>
  );
}
