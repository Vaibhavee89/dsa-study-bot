import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  PLAN_PROBLEM_COUNT,
  buildStudyPlan,
  clearStudyPlan,
  evaluatePlan,
  getStudyPlan,
  planContextLines,
  sanitizePlan,
  saveStudyPlan,
  type StudyPlan,
} from "@/lib/study-plan";
import { computeCoverage } from "@/lib/learner-profile";
import { getLearnerContextForChat } from "@/lib/coach-context";
import { resetProgress, type UserProgress } from "@/lib/progress";
import type { StudySignals } from "@/lib/study-signals";
import type { Problem } from "@/data/types";

const emptyProgress = (): UserProgress => ({
  dayStreak: 0,
  lastActiveDate: "",
  totalProblemsAttempted: 0,
  totalProblemsCompleted: 0,
  problems: {},
  topicProgress: {},
});
const noSignals: StudySignals = { quiz: {}, cards: {} };

const problem = (
  id: string,
  difficulty: Problem["difficulty"],
  topics: string[],
): Problem =>
  ({
    id,
    title: `Problem ${id}`,
    difficulty,
    topics,
    leetcodeUrl: `https://leetcode.com/problems/${id}/`,
  }) as Problem;

const bank = Array.from({ length: 8 }, (_, i) =>
  problem(`p${i}`, "medium", ["arrays"]),
);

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

const build = (signals: StudySignals = noSignals) =>
  buildStudyPlan(
    {
      stats: null,
      submissions: [],
      progress: emptyProgress(),
      problems: bank,
      signals,
    },
    1_000_000,
  );

describe("buildStudyPlan", () => {
  it("lists the next problems and three measurable goals", () => {
    const plan = build();
    const problems = plan.items.filter((i) => i.kind === "problem");
    const goals = plan.items.filter((i) => i.kind === "goal");
    expect(problems).toHaveLength(PLAN_PROBLEM_COUNT);
    expect(goals.map((g) => g.id)).toEqual([
      "goal-topic",
      "goal-quiz",
      "goal-cards",
    ]);
    expect(plan.level).toBe("Beginner");
    expect(plan.focus).toBe("Arrays & Hashing");
  });

  it("baselines goals against current practice so only new work counts", () => {
    const plan = build({
      quiz: { arrays: { answered: 7, correct: 7, lastAt: 1 } },
      cards: { a: { box: 2, due: 0, reviews: 4, lastAt: 1 } },
    });
    const quiz = plan.items.find((i) => i.id === "goal-quiz");
    const cards = plan.items.find((i) => i.id === "goal-cards");
    expect(quiz).toMatchObject({ baseline: 7, target: 12 });
    expect(cards).toMatchObject({ baseline: 4 });
  });

  it("mentions the weakest quiz topic", () => {
    const plan = build({
      quiz: { graph: { answered: 5, correct: 0, lastAt: 1 } },
      cards: {},
    });
    const quiz = plan.items.find((i) => i.id === "goal-quiz");
    expect(quiz && quiz.kind === "goal" && quiz.detail).toMatch(/Graphs/);
  });
});

describe("evaluatePlan", () => {
  const ctx = (
    progress = emptyProgress(),
    signals = noSignals,
  ): Parameters<typeof evaluatePlan>[1] => ({
    progress,
    coverage: computeCoverage(null, progress),
    signals,
  });

  it("starts with nothing done", () => {
    const ev = evaluatePlan(build(), ctx());
    expect(ev.doneCount).toBe(0);
    expect(ev.percent).toBe(0);
  });

  it("ticks a problem when it is completed (e.g. from a LeetCode sync)", () => {
    const plan = build();
    const first = plan.items[0];
    const progress = emptyProgress();
    progress.problems[first.id] = {
      problemId: first.id,
      status: "completed",
      attempts: 1,
      lastAttempted: "2026-12-01",
      hintsUsed: [],
    };
    const ev = evaluatePlan(plan, ctx(progress));
    expect(ev.items[0].done).toBe(true);
    expect(ev.doneCount).toBe(1);
  });

  it("measures goals as progress since the plan was created", () => {
    const plan = build();
    const signals: StudySignals = {
      quiz: { arrays: { answered: 3, correct: 2, lastAt: 1 } },
      cards: { a: { box: 2, due: 0, reviews: 5, lastAt: 1 } },
    };
    const ev = evaluatePlan(plan, ctx(emptyProgress(), signals));
    const quiz = ev.items.find((e) => e.item.id === "goal-quiz")!;
    expect(quiz).toMatchObject({ amount: 3, total: 5, done: false });
    const cards = ev.items.find((e) => e.item.id === "goal-cards")!;
    expect(cards.done).toBe(true); // 5 reviews meets the 5-card goal
  });

  it("completes the topic goal from solved counts", () => {
    const plan = build();
    const progress = emptyProgress();
    progress.topicProgress.arrays = { attempted: 3, completed: 3 };
    const goal = evaluatePlan(plan, ctx(progress)).items.find(
      (e) => e.item.id === "goal-topic",
    )!;
    expect(goal.done).toBe(true);
  });
});

describe("storage", () => {
  it("round-trips a plan", () => {
    const plan = build();
    saveStudyPlan(plan);
    expect(getStudyPlan()).toEqual(plan);
    clearStudyPlan();
    expect(getStudyPlan()).toBeNull();
  });

  it("rejects malformed plans and drops bad items", () => {
    expect(sanitizePlan(null)).toBeNull();
    expect(sanitizePlan({ createdAt: 1, items: [] })).toBeNull();
    const plan = sanitizePlan({
      createdAt: 1,
      items: [
        { kind: "problem", id: "a", title: "A", difficulty: "easy" },
        { kind: "problem", id: "b", title: "B", difficulty: "nightmare" },
        {
          kind: "goal",
          id: "g",
          label: "G",
          metric: "nope",
          baseline: 0,
          target: 1,
        },
        "junk",
      ],
    }) as StudyPlan;
    expect(plan.items.map((i) => i.id)).toEqual(["a"]);
  });

  it("is deleted when the study history is cleared", () => {
    saveStudyPlan(build());
    resetProgress();
    expect(getStudyPlan()).toBeNull();
  });
});

describe("coach awareness", () => {
  it("summarises open items", () => {
    const plan = build();
    const ev = evaluatePlan(plan, {
      progress: emptyProgress(),
      coverage: computeCoverage(null, emptyProgress()),
      signals: noSignals,
    });
    const lines = planContextLines(plan, ev, 1_000_000 + 3 * 86_400_000);
    expect(lines[0]).toBe(
      `Saved study plan (created 3 days ago): 0 of ${ev.total} items done`,
    );
    expect(lines[1]).toMatch(/^Still to do: Problem p/);
  });

  it("tells the coach when the plan is complete", () => {
    const plan = build();
    const progress = emptyProgress();
    for (const i of plan.items)
      if (i.kind === "problem")
        progress.problems[i.id] = {
          problemId: i.id,
          status: "completed",
          attempts: 1,
          lastAttempted: "",
          hintsUsed: [],
        };
    progress.topicProgress.arrays = { attempted: 9, completed: 9 };
    const signals: StudySignals = {
      quiz: { arrays: { answered: 9, correct: 9, lastAt: 1 } },
      cards: { a: { box: 2, due: 0, reviews: 9, lastAt: 1 } },
    };
    const ev = evaluatePlan(plan, {
      progress,
      coverage: computeCoverage(null, progress),
      signals,
    });
    expect(planContextLines(plan, ev)[1]).toMatch(/suggest a new plan/);
  });

  it("includes the saved plan in the chat context", () => {
    saveStudyPlan({ ...build(), createdAt: Date.now() });
    expect(getLearnerContextForChat()).toMatch(
      /Saved study plan \(created today\): 0 of \d+ items done/,
    );
  });
});
