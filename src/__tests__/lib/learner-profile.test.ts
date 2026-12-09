import { describe, it, expect } from "vitest";
import {
  buildLearnerProfile,
  computeCoverage,
  estimateLevel,
  formatLearnerContext,
  MAX_CONTEXT_CHARS,
  ROADMAP,
  summarizePractice,
} from "@/lib/learner-profile";
import type { LeetCodeStats } from "@/lib/leetcode";
import type { UserProgress } from "@/lib/progress";
import type { Problem } from "@/data/types";

const emptyProgress = (): UserProgress => ({
  dayStreak: 0,
  lastActiveDate: "",
  totalProblemsAttempted: 0,
  totalProblemsCompleted: 0,
  problems: {},
  topicProgress: {},
});

const stats = (over: Partial<LeetCodeStats> = {}): LeetCodeStats => ({
  username: "secret_user",
  realName: null,
  avatar: null,
  ranking: 1000,
  solved: { all: 120, easy: 60, medium: 50, hard: 10 },
  streak: 4,
  totalActiveDays: 80,
  topics: [
    { tagSlug: "array", tagName: "Array", solved: 70 },
    { tagSlug: "hash-table", tagName: "Hash Table", solved: 40 },
    { tagSlug: "two-pointers", tagName: "Two Pointers", solved: 12 },
    { tagSlug: "sliding-window", tagName: "Sliding Window", solved: 3 },
    { tagSlug: "tree", tagName: "Tree", solved: 9 },
    { tagSlug: "binary-tree", tagName: "Binary Tree", solved: 11 },
  ],
  contest: null,
  languages: [{ name: "Python3", solved: 120 }],
  fetchedAt: "2026-12-01T00:00:00.000Z",
  ...over,
});

const problem = (
  id: string,
  difficulty: Problem["difficulty"],
  topics: string[],
): Problem =>
  ({
    id,
    title: id,
    difficulty,
    topics,
    leetcodeUrl: `https://leetcode.com/problems/${id}/`,
  }) as unknown as Problem;

describe("estimateLevel", () => {
  const t = (solved: number, easy: number, medium: number, hard: number) => ({
    solved,
    easy,
    medium,
    hard,
  });

  it("grades by volume and difficulty mix", () => {
    expect(estimateLevel(t(20, 18, 2, 0), null, true).label).toBe("Beginner");
    expect(estimateLevel(t(120, 60, 50, 10), null, true).label).toBe(
      "Intermediate",
    );
    expect(estimateLevel(t(300, 120, 150, 30), null, true).label).toBe(
      "Advanced",
    );
    expect(estimateLevel(t(700, 200, 380, 120), null, true).label).toBe(
      "Expert",
    );
  });

  it("does not call lots of easy problems intermediate", () => {
    expect(estimateLevel(t(100, 95, 5, 0), null, true).label).toBe("Beginner");
  });

  it("lets a strong contest rating raise the level, never lower it", () => {
    const contest = { rating: 2100, attended: 10, topPercentage: 3 };
    expect(estimateLevel(t(60, 40, 18, 2), contest, true).label).toBe("Expert");
    const weak = { rating: 1300, attended: 5, topPercentage: 80 };
    expect(estimateLevel(t(300, 120, 150, 30), weak, true).label).toBe(
      "Advanced",
    );
  });

  it("explains its estimate", () => {
    const { reasons } = estimateLevel(t(120, 60, 50, 10), null, true);
    expect(reasons.join(" ")).toMatch(/120 solved/);
    expect(reasons.join(" ")).toMatch(/50% of solves are medium or hard/);
  });

  it("falls back to app progress without LeetCode", () => {
    const level = estimateLevel(t(3, 3, 0, 0), null, false);
    expect(level.label).toBe("Beginner");
    expect(level.reasons[0]).toMatch(/rough estimate/);
  });
});

describe("computeCoverage", () => {
  it("follows the roadmap order and grades each topic", () => {
    const coverage = computeCoverage(stats(), emptyProgress());
    expect(coverage.map((c) => c.key)).toEqual(ROADMAP.map((s) => s.key));
    const by = Object.fromEntries(coverage.map((c) => [c.key, c]));
    expect(by["arrays-hashing"]).toMatchObject({
      solved: 70,
      status: "strong",
    });
    expect(by["two-pointers"].status).toBe("strong");
    expect(by["sliding-window"]).toMatchObject({
      solved: 3,
      status: "started",
    });
    expect(by["graphs"].status).toBe("untouched");
  });

  it("takes the max of overlapping tags instead of summing", () => {
    const by = Object.fromEntries(
      computeCoverage(stats(), emptyProgress()).map((c) => [c.key, c]),
    );
    expect(by["trees"].solved).toBe(11);
  });

  it("uses app progress when it is higher", () => {
    const progress = emptyProgress();
    progress.topicProgress["graph"] = { attempted: 2, completed: 2 };
    const by = Object.fromEntries(
      computeCoverage(stats(), progress).map((c) => [c.key, c]),
    );
    expect(by["graphs"]).toMatchObject({ solved: 2, status: "started" });
  });
});

describe("buildLearnerProfile", () => {
  const bank = [
    problem("easy-window", "easy", ["sliding-window"]),
    problem("medium-window", "medium", ["sliding-window", "strings"]),
    problem("medium-graph", "medium", ["graph"]),
    problem("hard-dp", "hard", ["dynamic-programming"]),
    problem("solved-recently", "medium", ["sliding-window"]),
    problem("done-in-app", "medium", ["sliding-window"]),
  ];

  const input = () => {
    const progress = emptyProgress();
    progress.problems["done-in-app"] = {
      problemId: "done-in-app",
      status: "completed",
      attempts: 1,
      lastAttempted: "2026-11-01",
      hintsUsed: [1, 2],
    };
    return {
      stats: stats(),
      submissions: [
        {
          title: "Solved Recently",
          titleSlug: "solved-recently",
          solvedAt: "2026-11-30T00:00:00.000Z",
        },
      ],
      progress,
      problems: bank,
    };
  };

  it("identifies the next topic, strengths and gaps", () => {
    const profile = buildLearnerProfile(input());
    expect(profile.level.label).toBe("Intermediate");
    expect(profile.nextTopic?.name).toBe("Sliding Window");
    expect(profile.strengths.map((s) => s.key)).toContain("arrays-hashing");
    expect(profile.gaps[0].key).toBe("sliding-window");
  });

  it("recommends unsolved problems on the next topic at a fitting difficulty", () => {
    const recs = buildLearnerProfile(input()).recommendations;
    const ids = recs.map((r) => r.id);
    expect(ids[0]).toBe("medium-window");
    expect(ids).not.toContain("solved-recently");
    expect(ids).not.toContain("done-in-app");
    expect(recs[0].reason).toBe(
      "practises Sliding Window, your next roadmap step; medium suits an intermediate level",
    );
  });

  it("orders recommendations by the stretch setting", () => {
    const wide = [
      problem("hard-window", "hard", ["sliding-window"]),
      problem("easy-window", "easy", ["sliding-window"]),
      problem("medium-window", "medium", ["sliding-window"]),
    ];
    const ids = (stretch: "balanced" | "medium-stretch" | "hard-prep") =>
      buildLearnerProfile({
        ...input(),
        problems: wide,
        stretch,
      }).recommendations.map((r) => r.id);

    expect(ids("medium-stretch")[0]).toBe("medium-window");
    expect(ids("hard-prep")[0]).toBe("hard-window");
    expect(ids("hard-prep").at(-1)).toBe("easy-window");
  });

  it("works with app progress only", () => {
    const profile = buildLearnerProfile({ ...input(), stats: null });
    expect(profile.hasLeetCode).toBe(false);
    expect(profile.totals.solved).toBe(1);
    expect(profile.activity.hintsUsed).toBe(2);
    expect(profile.recommendations.length).toBeGreaterThan(0);
  });
});

describe("formatLearnerContext", () => {
  it("summarises the profile without the username", () => {
    const text = formatLearnerContext(
      buildLearnerProfile({
        stats: stats({
          contest: { rating: 1650, attended: 4, topPercentage: 30 },
        }),
        submissions: [],
        progress: emptyProgress(),
      }),
    );
    expect(text).toMatch(/Estimated level: Intermediate/);
    expect(text).toMatch(/Contests: rating 1650, 4 attended, top 30%/);
    expect(text).toMatch(/Sliding Window: 3 solved, started/);
    expect(text).toMatch(/Next roadmap topic: Sliding Window/);
    expect(text).not.toContain("secret_user");
  });

  it("caps its length", () => {
    const many = Array.from({ length: 400 }, (_, i) => ({
      title: `A very long problem title number ${i}`,
      titleSlug: `p-${i}`,
      solvedAt: "2026-11-30T00:00:00.000Z",
    }));
    const profile = buildLearnerProfile({
      stats: stats(),
      submissions: many,
      progress: emptyProgress(),
    });
    profile.activity.recentSolves = many.map((m) => m.title);
    expect(formatLearnerContext(profile).length).toBeLessThanOrEqual(
      MAX_CONTEXT_CHARS,
    );
  });
});

describe("practice signals (quizzes and flashcards)", () => {
  const signals = {
    quiz: {
      graph: { answered: 5, correct: 1, lastAt: 1 }, // 20%: weak
      stack: { answered: 4, correct: 4, lastAt: 1 }, // 100%: strong
      trie: { answered: 2, correct: 0, lastAt: 1 }, // too few answers
    },
    cards: {
      a: { box: 4, due: 0, reviews: 3, lastAt: 1 }, // learned and due
      b: { box: 1, due: 9_999_999_999_999, reviews: 1, lastAt: 1 },
    },
  };

  it("summarises accuracy, weak and strong topics and flashcards", () => {
    const p = summarizePractice(signals, 1000);
    expect(p.quizAnswered).toBe(11);
    expect(p.quizAccuracy).toBe(45);
    expect(p.weakTopics.map((t) => t.name)).toEqual(["Graphs"]);
    expect(p.strongTopics.map((t) => t.name)).toEqual(["Stack"]);
    expect(p.cardsReviewed).toBe(2);
    expect(p.cardsLearned).toBe(1);
    expect(p.cardsDue).toBe(0); // card ids are not in the real deck
  });

  it("needs a minimum number of answers before judging a topic", () => {
    const p = summarizePractice(
      { quiz: { trie: { answered: 2, correct: 0, lastAt: 1 } }, cards: {} },
      0,
    );
    expect(p.weakTopics).toEqual([]);
    expect(p.quizAnswered).toBe(2);
  });

  it("puts quiz weak spots and flashcards into the coach context", () => {
    const profile = buildLearnerProfile({
      stats: null,
      submissions: [],
      progress: emptyProgress(),
      signals,
      now: 1000,
    });
    const text = formatLearnerContext(profile);
    expect(text).toMatch(/Practice: quizzes: 11 answered, 45% correct/);
    expect(text).toMatch(/flashcards: 2 reviewed, 1 well learned/);
    expect(text).toMatch(/Quiz weak spots: Graphs \(20% over 5 answers\)/);
    expect(text).toMatch(/Quiz strong spots: Stack/);
  });

  it("omits the practice lines when there is no activity", () => {
    const text = formatLearnerContext(
      buildLearnerProfile({
        stats: null,
        submissions: [],
        progress: emptyProgress(),
      }),
    );
    expect(text).not.toMatch(/Practice:|Quiz weak spots/);
  });

  it("recommends problems for a topic the learner keeps missing in quizzes", () => {
    const problems = [
      problem("a", "medium", ["graph"]),
      problem("b", "medium", ["math"]),
    ];
    // Everything else strong so "graph" is not already the next roadmap step.
    const base = {
      stats: stats({
        topics: ROADMAP.flatMap((r) =>
          r.leetcodeTags.map((t) => ({
            tagSlug: t,
            tagName: t,
            solved: r.strongAt + 5,
          })),
        ),
      }),
      submissions: [],
      progress: emptyProgress(),
      problems,
      now: 1000,
    };
    const without = buildLearnerProfile(base).recommendations;
    const withQuiz = buildLearnerProfile({
      ...base,
      signals: {
        quiz: { graph: { answered: 6, correct: 1, lastAt: 1 } },
        cards: {},
      },
    }).recommendations;
    expect(withQuiz[0].id).toBe("a");
    expect(withQuiz[0].reason).toMatch(/quiz accuracy is only 17%/);
    expect(without.length).toBe(2);
  });
});
