/**
 * GET /api/reviews?q=&app=&category=&rating=&severity=&week=&sort=&page=&pageSize=
 *
 * Rendering: dynamic (runs per request), because the answer depends on the
 * query string. Same search logic as the /reviews page.
 *
 * 200 { items, total, page, pageSize, pageCount }
 * 400 { error, issues: [{ param, message }] } for a bad param
 * 500 { error } if the data can't be loaded
 */
import { NextResponse, type NextRequest } from "next/server";

import { loadReviews } from "@/lib/data";
import { parseReviewQuery, searchReviews } from "@/lib/reviews-query";

export async function GET(request: NextRequest) {
  const query = parseReviewQuery(request.nextUrl.searchParams);
  if (!query.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", issues: query.issues },
      { status: 400 },
    );
  }

  try {
    const reviews = await loadReviews();
    return NextResponse.json(searchReviews(reviews, query.data));
  } catch (error) {
    // Log the details for us; never send file paths or stack traces out.
    console.error("GET /api/reviews failed", error);
    return NextResponse.json(
      { error: "Could not load reviews" },
      { status: 500 },
    );
  }
}
