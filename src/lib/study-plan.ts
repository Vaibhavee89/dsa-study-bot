import {
  buildLearnerProfile,
  recommendProblems,
  type LearnerInput,
  type TopicCoverage,
} from "@/lib/learner-profile";
import type { UserProgress } from "@/lib/progress";
import type { StudySignals } from "@/lib/study-signals";
import type { Difficulty } from "@/data/types";
import { STUDY_PLAN_CHANGE_EVENT, STUDY_PLAN_KEY } from "@/lib/study-plan-keys";

/**
 * A saved, self-ticking study plan: the next problems to solve plus a few
 * measurable goals. It is built from the learner profile (not parsed from the
 * coach's prose) and progress is derived from real data, so items complete
 * themselves when problems are solved (including via a LeetCode sync).
 */

export const PLAN_PROBLEM_COUNT = 5;
const QUIZ_GOAL = 5;
const TOPIC_GOAL = 3;

export interface PlanProblemItem {
  kind: "problem";
  id: string;
  title: string;
  difficulty: Difficulty;
  url?: string;
  reason: string;
}

export type GoalMetric = "topic-solved" | "quiz-answers" | "cards-reviewed";

export interface PlanGoalItem {
  kind: "goal";
  id: string;
  label: string;
  detail?: string;
  metric: GoalMetric;
  /** Roadmap step key, for "topic-solved" goals. */
  topicKey?: string;
  /** Value of the metric when the plan was created. */
  baseline: number;
  /** Absolute value of the metric at which the goal is met. */
  target: number;
}

export type PlanItem = PlanProblemItem | PlanGoalItem;

export interface StudyPlan {
  createdAt: number;
  level: string;
  /** Name of the roadmap topic the plan focuses on, if any. */
  focus: string | null;
  items: PlanItem[];
}

export interface EvaluatedItem {
  item: PlanItem;
  done: boolean;
  /** Progress towards a goal (0 to total); undefined for problems. */
  amount?: number;
  total?: number;
}

export interface PlanEvaluation {
  items: EvaluatedItem[];
  doneCount: number;
  total: number;
  percent: number;
}

const sumReviews = (s: StudySignals) =>
  Object.values(s.cards).reduce((n, c) => n + c.reviews, 0);
const sumAnswered = (s: StudySignals) =>
  Object.values(s.quiz).reduce((n, q) => n + q.answered, 0);

export function buildStudyPlan(
  input: LearnerInput,
  now = Date.now(),
): StudyPlan {
  const profile = buildLearnerProfile({ ...input, now });
  const recs = recommendProblems(
    profile.level.label,
    profile.coverage,
    { ...input, now },
    PLAN_PROBLEM_COUNT,
  );

  const items: PlanItem[] = recs.map((r) => ({
    kind: "problem",
    id: r.id,
    title: r.title,
    difficulty: r.difficulty,
    url: r.url,
    reason: r.reason,
  }));

  const signals = input.signals ?? { quiz: {}, cards: {} };
  const next = profile.nextTopic;
  if (next) {
    items.push({
      kind: "goal",
      id: "goal-topic",
      label: `Solve ${TOPIC_GOAL} more ${next.name} problems`,
      detail: "Your next roadmap step",
      metric: "topic-solved",
      topicKey: next.key,
      baseline: next.solved,
      target: next.solved + TOPIC_GOAL,
    });
  }

  const weak = profile.practice.weakTopics[0];
  const quizBase = sumAnswered(signals);
  items.push({
    kind: "goal",
    id: "goal-quiz",
    label: `Answer ${QUIZ_GOAL} quiz questions`,
    detail: weak ? `${weak.name} is your weakest quiz topic` : undefined,
    metric: "quiz-answers",
    baseline: quizBase,
    target: quizBase + QUIZ_GOAL,
  });

  const due = profile.practice.cardsDue;
  const cardCount = due > 0 ? Math.min(due, 10) : 5;
  const cardBase = sumReviews(signals);
  items.push({
    kind: "goal",
    id: "goal-cards",
    label: `Review ${cardCount} flashcards`,
    detail: due > 0 ? `${due} due for review now` : undefined,
    metric: "cards-reviewed",
    baseline: cardBase,
    target: cardBase + cardCount,
  });

  return {
    createdAt: now,
    level: profile.level.label,
    focus: next?.name ?? null,
    items,
  };
}

export function evaluatePlan(
  plan: StudyPlan,
  ctx: {
    progress: UserProgress;
    coverage: TopicCoverage[];
    signals: StudySignals;
  },
): PlanEvaluation {
  const items: EvaluatedItem[] = plan.items.map((item) => {
    if (item.kind === "problem") {
      return {
        item,
        done: ctx.progress.problems[item.id]?.status === "completed",
      };
    }
    const current =
      item.metric === "topic-solved"
        ? (ctx.coverage.find((c) => c.key === item.topicKey)?.solved ?? 0)
        : item.metric === "quiz-answers"
          ? sumAnswered(ctx.signals)
          : sumReviews(ctx.signals);
    const total = Math.max(1, item.target - item.baseline);
    const amount = Math.min(Math.max(current - item.baseline, 0), total);
    return { item, done: amount >= total, amount, total };
  });

  const doneCount = items.filter((i) => i.done).length;
  return {
    items,
    doneCount,
    total: items.length,
    percent: items.length ? Math.round((doneCount / items.length) * 100) : 0,
  };
}

/** Compact lines describing the saved plan, for the coach's context. */
export function planContextLines(
  plan: StudyPlan,
  evaluation: PlanEvaluation,
  now = Date.now(),
): string[] {
  const days = Math.max(0, Math.floor((now - plan.createdAt) / 86_400_000));
  const age =
    days === 0
      ? "created today"
      : `created ${days} day${days === 1 ? "" : "s"} ago`;
  const lines = [
    `Saved study plan (${age}): ${evaluation.doneCount} of ${evaluation.total} items done`,
  ];
  const open = evaluation.items.filter((i) => !i.done);
  if (open.length === 0) {
    lines.push("The saved plan is complete: suggest a new plan.");
    return lines;
  }
  lines.push(
    `Still to do: ${open
      .slice(0, 6)
      .map((e) =>
        e.item.kind === "problem"
          ? `${e.item.title} (${e.item.difficulty})`
          : e.item.label,
      )
      .join("; ")}`,
  );
  return lines;
}

// --- Storage ---------------------------------------------------------------

const MAX_ITEMS = 20;
const str = (v: unknown, max = 300): string | null =>
  typeof v === "string" && v.length > 0 ? v.slice(0, max) : null;
const finite = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

const DIFFICULTIES = ["easy", "medium", "hard"] as const;
const METRICS: GoalMetric[] = [
  "topic-solved",
  "quiz-answers",
  "cards-reviewed",
];

/** Validates an untrusted stored plan; returns null when unusable. */
export function sanitizePlan(input: unknown): StudyPlan | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const createdAt = finite(raw.createdAt);
  if (createdAt === null || !Array.isArray(raw.items)) return null;

  const items: PlanItem[] = [];
  for (const entry of raw.items.slice(0, MAX_ITEMS)) {
    const e = (entry ?? {}) as Record<string, unknown>;
    const id = str(e.id, 100);
    if (!id) continue;
    if (e.kind === "problem") {
      const title = str(e.title);
      const difficulty = DIFFICULTIES.find((d) => d === e.difficulty);
      if (!title || !difficulty) continue;
      items.push({
        kind: "problem",
        id,
        title,
        difficulty,
        url: str(e.url, 500) ?? undefined,
        reason: str(e.reason, 500) ?? "",
      });
    } else if (e.kind === "goal") {
      const label = str(e.label);
      const metric = METRICS.find((m) => m === e.metric);
      const baseline = finite(e.baseline);
      const target = finite(e.target);
      if (!label || !metric || baseline === null || target === null) continue;
      items.push({
        kind: "goal",
        id,
        label,
        detail: str(e.detail) ?? undefined,
        metric,
        topicKey: str(e.topicKey, 100) ?? undefined,
        baseline,
        target,
      });
    }
  }
  if (items.length === 0) return null;
  return {
    createdAt,
    level: str(raw.level, 40) ?? "",
    focus: str(raw.focus, 100),
    items,
  };
}

// useSyncExternalStore needs a stable snapshot, so cache by the stored string.
let cachedRaw: string | null | undefined;
let cachedValue: StudyPlan | null = null;

export function getStudyPlan(): StudyPlan | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STUDY_PLAN_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try {
    cachedValue = raw ? sanitizePlan(JSON.parse(raw)) : null;
  } catch {
    cachedValue = null;
  }
  return cachedValue;
}

export function saveStudyPlan(plan: StudyPlan): void {
  try {
    localStorage.setItem(STUDY_PLAN_KEY, JSON.stringify(plan));
  } catch {
    // Storage unavailable: the plan just won't persist.
  }
  window.dispatchEvent(new Event(STUDY_PLAN_CHANGE_EVENT));
}

export function clearStudyPlan(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STUDY_PLAN_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(STUDY_PLAN_CHANGE_EVENT));
}

export function subscribeStudyPlan(callback: () => void): () => void {
  window.addEventListener(STUDY_PLAN_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(STUDY_PLAN_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
