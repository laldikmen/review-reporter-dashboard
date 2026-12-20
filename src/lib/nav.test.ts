import { describe, expect, it } from "vitest";

import { formatDate } from "./format";
import { appInitials, ariaCurrent, isPipelineHealthy, modelLabel } from "./nav";

describe("ariaCurrent", () => {
  it('is "page" only for the exact page', () => {
    expect(ariaCurrent("/", "/")).toBe("page");
    expect(ariaCurrent("/reports", "/reports")).toBe("page");
    expect(ariaCurrent("/reports", "/")).toBeUndefined();
  });

  it('is "true" inside a section only when matchNested is set', () => {
    expect(ariaCurrent("/reports/2026-12-14", "/reports", true)).toBe("true");
    expect(ariaCurrent("/reports/2026-12-14", "/reports")).toBeUndefined();
  });

  it("never treats Overview as a section, and needs a full path segment", () => {
    expect(ariaCurrent("/reviews", "/", true)).toBeUndefined();
    expect(ariaCurrent("/reportsxyz", "/reports", true)).toBeUndefined();
  });
});

describe("display helpers", () => {
  it("makes app initials", () => {
    expect(appInitials("Clash Royale")).toBe("CR");
    expect(appInitials("Duolingo")).toBe("Du");
    expect(appInitials("revolut")).toBe("Re");
  });

  it("names the labeling model", () => {
    expect(modelLabel("claude-haiku-5-5")).toBe("Claude Haiku");
    expect(modelLabel("gemini-2.5-flash")).toBe("gemini-2.5-flash");
  });

  it("formats dates in UTC", () => {
    // 23:30 at UTC-5 is already the 15th in UTC.
    expect(formatDate("2026-12-14T23:30:00-05:00")).toBe("15 Dec 2026");
  });

  it("calls the pipeline healthy up to 8 days after the last report", () => {
    const asOf = "2026-12-14T08:05:00+00:00";
    expect(isPipelineHealthy(asOf, "2026-12-19T11:48:30+00:00")).toBe(true);
    expect(isPipelineHealthy(asOf, "2026-12-22T08:05:00+00:00")).toBe(true);
    expect(isPipelineHealthy(asOf, "2026-12-22T08:05:01+00:00")).toBe(false);
  });
});
