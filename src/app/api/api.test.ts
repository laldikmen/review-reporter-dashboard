// Calls the route handlers directly, the way Next.js would for a request.
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { GET as getReport } from "./reports/[week]/route";
import { GET as getReviews } from "./reviews/route";

function reviewsRequest(query: string) {
  return new NextRequest(`http://localhost/api/reviews?${query}`);
}

function reportRequest(week: string) {
  return getReport(new Request(`http://localhost/api/reports/${week}`), {
    params: Promise.resolve({ week }),
  });
}

describe("GET /api/reviews", () => {
  it("returns one page of matching reviews", async () => {
    const response = await getReviews(
      reviewsRequest("app=duolingo&rating=1&pageSize=3"),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ page: 1, pageSize: 3 });
    expect(body.items).toHaveLength(3);
    expect(body.total).toBeGreaterThan(3);
    for (const review of body.items)
      expect(review).toMatchObject({ app: "duolingo", rating: 1 });
  });

  it("answers 400 and names the bad params", async () => {
    const response = await getReviews(reviewsRequest("rating=6&pageSize=500"));
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Invalid query parameters");
    expect(body.issues.map((issue: { param: string }) => issue.param)).toEqual([
      "rating",
      "pageSize",
    ]);
  });
});

describe("GET /api/reports/[week]", () => {
  it("returns the report", async () => {
    const response = await reportRequest("2026-12-14");
    expect(response.status).toBe(200);
    expect((await response.json()).week).toBe("2026-12-14");
  });

  it("answers 404 for a week without a report", async () => {
    const response = await reportRequest("2025-01-06");
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: "No report for the week of 2025-01-06",
    });
  });

  it("answers 400 for something that isn't a date", async () => {
    const response = await reportRequest("last-week");
    expect(response.status).toBe(400);
  });
});
