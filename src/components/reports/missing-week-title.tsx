"use client";
// A not-found page doesn't receive the URL params, so this small client
// piece reads the week from the address bar to name it in the heading.

import { usePathname } from "next/navigation";

import { formatDate } from "@/lib/format";

export function MissingWeekTitle() {
  const pathname = usePathname();
  const week = pathname.match(/^\/reports\/(\d{4}-\d{2}-\d{2})\/?$/)?.[1];
  const valid =
    week !== undefined && !Number.isNaN(Date.parse(`${week}T00:00:00Z`));
  return (
    <>
      {valid
        ? `No report for the week of ${formatDate(week)}`
        : "No report for that week"}
    </>
  );
}
