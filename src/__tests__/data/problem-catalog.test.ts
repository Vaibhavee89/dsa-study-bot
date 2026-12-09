import { describe, it, expect } from "vitest";
import { PROBLEM_CATALOG, catalogToProblems } from "@/data/problem-catalog";
import { curatedProblems, problems } from "@/data/problems";
import { topics } from "@/data/topics";
import { ROADMAP } from "@/lib/learner-profile";
import { matchSolvedProblems, slugFromUrl } from "@/lib/leetcode-sync";
import { buildLearnerProfile } from "@/lib/learner-profile";
import { buildStudyPlan } from "@/lib/study-plan";
import type { UserProgress } from "@/lib/progress";

describe("problem catalog", () => {
  it("is a substantial curated list", () => {
    expect(PROBLEM_CATALOG.length).toBeGreaterThanOrEqual(140);
    expect(problems.length).toBeGreaterThanOrEqual(140);
  });

  it("has unique LeetCode ids and slugs", () => {
    const ids = PROBLEM_CATALOG.map((e) => e[0]);
    const slugs = PROBLEM_CATALOG.map((e) => e[1]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("only uses known topics and difficulties", () => {
    const known = new Set(topics.map((t) => t.slug));
    for (const [, slug, , difficulty, entryTopics] of PROBLEM_CATALOG) {
      expect(["easy", "medium", "hard"], slug).toContain(difficulty);
      expect(entryTopics.length, slug).toBeGreaterThan(0);
      for (const t of entryTopics)
        expect(known.has(t), `${slug}: ${t}`).toBe(true);
    }
  });

  it("builds problems with a working LeetCode link and slug id", () => {
    for (const p of catalogToProblems(new Set(), new Set())) {
      expect(p.leetcodeUrl).toBe(`https://leetcode.com/problems/${p.id}/`);
      expect(slugFromUrl(p.leetcodeUrl)).toBe(p.id);
      expect(p.description).toContain(`#${p.leetcodeId}`);
    }
  });

  it("does not duplicate a problem the hand-written set already covers", () => {
    const slugs = problems.map((p) => slugFromUrl(p.leetcodeUrl));
    expect(new Set(slugs).size).toBe(slugs.length);
    const ids = problems.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    // The hand-written version (with hints) wins over the catalog entry.
    expect(
      problems.find((p) => p.id === "two-sum")?.hints.length,
    ).toBeGreaterThan(0);
    // ...and every hand-written problem is still present, unchanged.
    for (const c of curatedProblems) {
      expect(problems).toContain(c);
    }
  });

  it("gives every roadmap step enough problems to recommend", () => {
    for (const step of ROADMAP) {
      const count = problems.filter((p) =>
        p.topics.some((t) => step.appTopics.includes(t)),
      ).length;
      // Trie and union-find are small topics; the rest should be well covered.
      expect(count, step.name).toBeGreaterThanOrEqual(
        ["trie", "union-find"].includes(step.key) ? 3 : 5,
      );
    }
  });
});

describe("the larger bank in the app's features", () => {
  const progress = (): UserProgress => ({
    dayStreak: 0,
    lastActiveDate: "",
    totalProblemsAttempted: 0,
    totalProblemsCompleted: 0,
    problems: {},
    topicProgress: {},
  });

  it("matches LeetCode submissions to catalog problems for auto-complete", () => {
    const matched = matchSolvedProblems([
      { title: "3Sum", titleSlug: "3sum", solvedAt: "2026-12-01T00:00:00Z" },
      {
        title: "Coin Change",
        titleSlug: "coin-change",
        solvedAt: "2026-12-02T00:00:00Z",
      },
      {
        title: "Not in bank",
        titleSlug: "zigzag-conversion-xyz",
        solvedAt: "2026-12-03T00:00:00Z",
      },
    ]);
    expect(matched.map((m) => m.problem.id).sort()).toEqual([
      "3sum",
      "coin-change",
    ]);
  });

  it("recommends a new learner problems from the first roadmap step", () => {
    const { recommendations } = buildLearnerProfile({
      stats: null,
      submissions: [],
      progress: progress(),
    });
    expect(recommendations).toHaveLength(3);
    for (const r of recommendations) {
      const p = problems.find((x) => x.id === r.id)!;
      expect(
        p.topics.some((t) => ["arrays", "hash-table", "strings"].includes(t)),
      ).toBe(true);
    }
  });

  it("builds a full five-problem plan with no repeats", () => {
    const plan = buildStudyPlan({
      stats: null,
      submissions: [],
      progress: progress(),
    });
    const ids = plan.items.filter((i) => i.kind === "problem").map((i) => i.id);
    expect(ids).toHaveLength(5);
    expect(new Set(ids).size).toBe(5);
  });

  it("stops recommending a problem once it is completed", () => {
    const done = progress();
    const first = buildLearnerProfile({
      stats: null,
      submissions: [],
      progress: done,
    }).recommendations[0];
    done.problems[first.id] = {
      problemId: first.id,
      status: "completed",
      attempts: 1,
      lastAttempted: "",
      hintsUsed: [],
    };
    const next = buildLearnerProfile({
      stats: null,
      submissions: [],
      progress: done,
    });
    expect(next.recommendations.map((r) => r.id)).not.toContain(first.id);
  });
});
