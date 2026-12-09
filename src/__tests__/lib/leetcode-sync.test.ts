import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  slugFromUrl,
  matchSolvedProblems,
  syncSolvedProblems,
} from "@/lib/leetcode-sync";
import { getProgress } from "@/lib/progress";
import type { Problem } from "@/data/types";
import type { LeetCodeSubmission } from "@/lib/leetcode";

const problem = (id: string, slug: string, topics: string[] = ["arrays"]) =>
  ({
    id,
    title: id,
    leetcodeUrl: `https://leetcode.com/problems/${slug}/`,
    topics,
  }) as unknown as Problem;

const sub = (titleSlug: string, solvedAt: string): LeetCodeSubmission => ({
  title: titleSlug,
  titleSlug,
  solvedAt,
});

const PROBLEMS = [
  problem("two-sum", "two-sum", ["arrays", "hash-table"]),
  problem("valid-parens", "valid-parentheses", ["stack"]),
  { id: "no-url", title: "x", topics: [] } as unknown as Problem,
];

describe("slugFromUrl", () => {
  it("extracts the slug", () => {
    expect(slugFromUrl("https://leetcode.com/problems/two-sum/")).toBe(
      "two-sum",
    );
    expect(slugFromUrl("https://leetcode.com/problems/two-sum/?x=1")).toBe(
      "two-sum",
    );
  });
  it("returns null for missing or foreign URLs", () => {
    expect(slugFromUrl(undefined)).toBeNull();
    expect(slugFromUrl("https://example.com/two-sum")).toBeNull();
  });
});

describe("matchSolvedProblems", () => {
  it("matches by slug, ignores unknown problems, keeps earliest solve", () => {
    const result = matchSolvedProblems(
      [
        sub("two-sum", "2026-03-05T10:00:00.000Z"),
        sub("two-sum", "2026-03-01T10:00:00.000Z"),
        sub("not-in-app", "2026-03-02T10:00:00.000Z"),
      ],
      PROBLEMS,
    );
    expect(result).toHaveLength(1);
    expect(result[0].problem.id).toBe("two-sum");
    expect(result[0].solvedAt).toBe("2026-03-01T10:00:00.000Z");
  });
});

describe("syncSolvedProblems", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.mocked(localStorage.getItem).mockImplementation(
      (k) => store.get(k) ?? null,
    );
    vi.mocked(localStorage.setItem).mockImplementation((k, v) => {
      store.set(k, String(v));
    });
    vi.mocked(localStorage.removeItem).mockImplementation((k) => {
      store.delete(k);
    });
  });

  it("marks problems completed with totals, topics, and solve date", () => {
    const result = syncSolvedProblems(
      [sub("two-sum", "2026-03-01T10:00:00.000Z")],
      PROBLEMS,
    );
    expect(result.newlyCompleted.map((p) => p.id)).toEqual(["two-sum"]);

    const progress = getProgress();
    expect(progress.problems["two-sum"]).toMatchObject({
      status: "completed",
      completedAt: "2026-03-01",
      attempts: 1,
    });
    expect(progress.totalProblemsCompleted).toBe(1);
    expect(progress.totalProblemsAttempted).toBe(1);
    expect(progress.topicProgress["hash-table"]).toEqual({
      attempted: 1,
      completed: 1,
    });
  });

  it("does not touch the day streak", () => {
    syncSolvedProblems([sub("two-sum", "2026-03-01T10:00:00.000Z")], PROBLEMS);
    expect(getProgress().dayStreak).toBe(0);
    expect(getProgress().lastActiveDate).toBe("");
  });

  it("is idempotent", () => {
    const subs = [sub("two-sum", "2026-03-01T10:00:00.000Z")];
    syncSolvedProblems(subs, PROBLEMS);
    const again = syncSolvedProblems(subs, PROBLEMS);
    expect(again.newlyCompleted).toHaveLength(0);
    expect(again.matched).toBe(1);
    expect(getProgress().totalProblemsCompleted).toBe(1);
  });
});
