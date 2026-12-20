import { describe, expect, it } from "vitest";

import { emptySentence, pageNumbers } from "./results";

const apps = [{ id: "duolingo", name: "Duolingo", initials: "Du" }];
const base = { sort: "severity", page: 1, pageSize: 10 } as const;

describe("pageNumbers", () => {
  it("shows every page when there are few", () => {
    expect(pageNumbers(1, 3)).toEqual([1, 2, 3]);
  });

  it("keeps first, last and neighbours, with gaps between", () => {
    expect(pageNumbers(1, 8)).toEqual([1, 2, "gap", 8]);
    expect(pageNumbers(5, 8)).toEqual([1, "gap", 4, 5, 6, "gap", 8]);
    expect(pageNumbers(8, 8)).toEqual([1, "gap", 7, 8]);
  });

  it("doesn't put a gap between neighbours", () => {
    expect(pageNumbers(3, 5)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("emptySentence", () => {
  it("describes every filter", () => {
    expect(
      emptySentence(
        {
          ...base,
          rating: 5,
          category: "performance",
          q: "refund",
          week: "2026-12-07",
        },
        apps,
      ),
    ).toBe(
      "Nobody wrote a 5-star performance review mentioning “refund” in 7–13 Dec.",
    );
  });

  it("uses “an” before a vowel", () => {
    expect(
      emptySentence(
        { ...base, category: "account_access", app: "duolingo" },
        apps,
      ),
    ).toBe("Nobody wrote an account_access review for Duolingo.");
  });
});
