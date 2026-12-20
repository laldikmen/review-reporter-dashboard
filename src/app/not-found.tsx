// Shown for any address that doesn't exist (and when a page calls notFound()
// without its own not-found.tsx).
import { Compass } from "lucide-react";
import type { Metadata } from "next";

import { ButtonLink } from "@/components/ui/button-link";
import { StateCard } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="lg:pt-10">
      <StateCard
        icon={Compass}
        headingLevel={1}
        title="Page not found"
        actions={
          <>
            <ButtonLink href="/reports">All reports</ButtonLink>
            <ButtonLink href="/" variant="primary" arrow>
              Go to overview
            </ButtonLink>
          </>
        }
      >
        There is nothing at this address. It may have a typo, or the page may
        have moved.
      </StateCard>
    </div>
  );
}
