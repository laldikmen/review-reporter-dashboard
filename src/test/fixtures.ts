import type { NavModel } from "@/lib/nav";

/** A small NavModel for component tests (real data is tested in data.test.ts). */
export const navFixture: NavModel = {
  reportCount: 4,
  apps: [
    { id: "clash-royale", name: "Clash Royale", initials: "CR" },
    { id: "duolingo", name: "Duolingo", initials: "Du" },
    { id: "revolut", name: "Revolut", initials: "Re" },
  ],
  pipeline: {
    healthy: true,
    dataThrough: "14 Dec 2026",
    labels: "Claude Haiku · prompt v2",
    nextRun: "Mon 08:00 UTC",
  },
};
