import { problems as allProblems } from "@/data/problems";
import type { Difficulty, Problem, TopicSlug } from "@/data/types";
import type { LeetCodeStats, LeetCodeSubmission } from "@/lib/leetcode";
import { slugFromUrl } from "@/lib/leetcode-sync";
import type { Stretch } from "@/lib/preferences";
import type { UserProgress } from "@/lib/progress";
import {
  EMPTY_SIGNALS,
  countDueCards,
  type StudySignals,
} from "@/lib/study-signals";

export type Level = "Beginner" | "Intermediate" | "Advanced" | "Expert";
export type TopicStatus = "strong" | "started" | "untouched";

/**
 * The order in which DSA topics are usually learned. Each step maps to the
 * app's own topic slugs and to LeetCode's tag slugs.
 */
export const ROADMAP: {
  key: string;
  name: string;
  appTopics: TopicSlug[];
  leetcodeTags: string[];
  /** Solved problems at which the topic counts as "strong". */
  strongAt: number;
}[] = [
  {
    key: "arrays-hashing",
    name: "Arrays & Hashing",
    appTopics: ["arrays", "hash-table", "strings"],
    leetcodeTags: ["array", "hash-table", "string"],
    strongAt: 20,
  },
  {
    key: "two-pointers",
    name: "Two Pointers",
    appTopics: ["two-pointers"],
    leetcodeTags: ["two-pointers"],
    strongAt: 10,
  },
  {
    key: "sliding-window",
    name: "Sliding Window",
    appTopics: ["sliding-window"],
    leetcodeTags: ["sliding-window"],
    strongAt: 8,
  },
  {
    key: "stack",
    name: "Stack",
    appTopics: ["stack"],
    leetcodeTags: ["stack", "monotonic-stack"],
    strongAt: 8,
  },
  {
    key: "binary-search",
    name: "Binary Search",
    appTopics: ["binary-search"],
    leetcodeTags: ["binary-search"],
    strongAt: 10,
  },
  {
    key: "linked-list",
    name: "Linked List",
    appTopics: ["linked-list"],
    leetcodeTags: ["linked-list"],
    strongAt: 8,
  },
  {
    key: "trees",
    name: "Trees",
    appTopics: ["tree", "binary-tree", "binary-search-tree"],
    leetcodeTags: ["tree", "binary-tree", "binary-search-tree"],
    strongAt: 15,
  },
  {
    key: "heap",
    name: "Heap / Priority Queue",
    appTopics: ["heap"],
    leetcodeTags: ["heap-priority-queue"],
    strongAt: 8,
  },
  {
    key: "backtracking",
    name: "Backtracking",
    appTopics: ["backtracking", "recursion"],
    leetcodeTags: ["backtracking", "recursion"],
    strongAt: 8,
  },
  {
    key: "graphs",
    name: "Graphs",
    appTopics: ["graph"],
    leetcodeTags: ["graph", "depth-first-search", "breadth-first-search"],
    strongAt: 12,
  },
  {
    key: "dynamic-programming",
    name: "Dynamic Programming",
    appTopics: ["dynamic-programming"],
    leetcodeTags: ["dynamic-programming"],
    strongAt: 15,
  },
  {
    key: "greedy",
    name: "Greedy",
    appTopics: ["greedy"],
    leetcodeTags: ["greedy"],
    strongAt: 8,
  },
  {
    key: "trie",
    name: "Trie",
    appTopics: ["trie"],
    leetcodeTags: ["trie"],
    strongAt: 4,
  },
  {
    key: "union-find",
    name: "Union Find",
    appTopics: ["union-find"],
    leetcodeTags: ["union-find"],
    strongAt: 4,
  },
  {
    key: "bit-manipulation",
    name: "Bit Manipulation",
    appTopics: ["bit-manipulation"],
    leetcodeTags: ["bit-manipulation"],
    strongAt: 5,
  },
  {
    key: "math",
    name: "Math",
    appTopics: ["math"],
    leetcodeTags: ["math"],
    strongAt: 8,
  },
];

export interface TopicCoverage {
  key: string;
  name: string;
  solved: number;
  status: TopicStatus;
}

/** Quiz answers needed in a topic before its accuracy counts as a signal. */
export const MIN_QUIZ_ANSWERS = 3;
export const WEAK_QUIZ_BELOW = 60;
export const STRONG_QUIZ_AT = 80;

export interface QuizTopicSummary {
  key: string;
  name: string;
  answered: number;
  /** Percentage 0-100. */
  accuracy: number;
}

export interface PracticeSummary {
  quizAnswered: number;
  quizAccuracy: number | null;
  weakTopics: QuizTopicSummary[];
  strongTopics: QuizTopicSummary[];
  cardsReviewed: number;
  cardsDue: number;
  cardsLearned: number;
}

export interface Recommendation {
  id: string;
  title: string;
  difficulty: Difficulty;
  url?: string;
  reason: string;
}

export interface LearnerProfile {
  hasLeetCode: boolean;
  level: { label: Level; reasons: string[] };
  totals: { solved: number; easy: number; medium: number; hard: number };
  contest: LeetCodeStats["contest"];
  coverage: TopicCoverage[];
  nextTopic: TopicCoverage | null;
  strengths: TopicCoverage[];
  gaps: TopicCoverage[];
  activity: {
    leetcodeStreak: number | null;
    leetcodeActiveDays: number | null;
    recentSolves: string[];
    appCompleted: number;
    appAttempted: number;
    appInProgress: number;
    hintsUsed: number;
    appStreak: number;
  };
  languages: string[];
  practice: PracticeSummary;
  recommendations: Recommendation[];
}

export interface LearnerInput {
  /** How challenging suggested problems should be (default: medium-stretch). */
  stretch?: Stretch;
  /** Null when no account is linked or sharing is turned off. */
  stats: LeetCodeStats | null;
  submissions: LeetCodeSubmission[];
  progress: UserProgress;
  problems?: Problem[];
  /** Quiz and flashcard history; empty when none has been recorded. */
  signals?: StudySignals;
  /** Current time in epoch ms (for due-card counts); defaults to now. */
  now?: number;
}

export function estimateLevel(
  totals: LearnerProfile["totals"],
  contest: LeetCodeStats["contest"],
  hasLeetCode: boolean,
): LearnerProfile["level"] {
  const { solved, medium, hard } = totals;
  const reasons: string[] = [];

  if (!hasLeetCode) {
    const label: Level = solved >= 10 ? "Intermediate" : "Beginner";
    reasons.push(
      `${solved} problem${solved === 1 ? "" : "s"} completed in this app (no LeetCode data, so this is a rough estimate)`,
    );
    return { label, reasons };
  }

  const harderShare = solved ? (medium + hard) / solved : 0;
  const pct = Math.round(harderShare * 100);
  reasons.push(
    `${solved} solved on LeetCode (${totals.easy} easy, ${medium} medium, ${hard} hard)`,
  );
  reasons.push(`${pct}% of solves are medium or hard`);

  let label: Level;
  if (solved >= 500 && hard >= 100) label = "Expert";
  else if (solved >= 200 && harderShare >= 0.4 && hard >= 20)
    label = "Advanced";
  else if (solved >= 50 && harderShare >= 0.15) label = "Intermediate";
  else label = "Beginner";

  if (contest) {
    reasons.push(
      `contest rating ${contest.rating} over ${contest.attended} contest${contest.attended === 1 ? "" : "s"}`,
    );
    const order: Level[] = ["Beginner", "Intermediate", "Advanced", "Expert"];
    const byRating: Level =
      contest.rating >= 2000
        ? "Expert"
        : contest.rating >= 1800
          ? "Advanced"
          : contest.rating >= 1500
            ? "Intermediate"
            : "Beginner";
    if (order.indexOf(byRating) > order.indexOf(label)) label = byRating;
  }

  return { label, reasons };
}

/** Rolls quiz answers up to roadmap topics and summarises flashcard reviews. */
export function summarizePractice(
  signals: StudySignals,
  now = Date.now(),
): PracticeSummary {
  const quizAnswered = Object.values(signals.quiz).reduce(
    (n, t) => n + t.answered,
    0,
  );
  const quizCorrect = Object.values(signals.quiz).reduce(
    (n, t) => n + t.correct,
    0,
  );

  const byStep: QuizTopicSummary[] = ROADMAP.flatMap((step) => {
    const stats = step.appTopics
      .map((t) => signals.quiz[t])
      .filter((t) => t !== undefined);
    const answered = stats.reduce((n, t) => n + t.answered, 0);
    if (answered < MIN_QUIZ_ANSWERS) return [];
    const correct = stats.reduce((n, t) => n + t.correct, 0);
    return [
      {
        key: step.key,
        name: step.name,
        answered,
        accuracy: Math.round((correct / answered) * 100),
      },
    ];
  });

  const cards = Object.values(signals.cards);
  return {
    quizAnswered,
    quizAccuracy: quizAnswered
      ? Math.round((quizCorrect / quizAnswered) * 100)
      : null,
    weakTopics: byStep
      .filter((t) => t.accuracy < WEAK_QUIZ_BELOW)
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 3),
    strongTopics: byStep
      .filter((t) => t.accuracy >= STRONG_QUIZ_AT)
      .sort((a, b) => b.accuracy - a.accuracy)
      .slice(0, 3),
    cardsReviewed: cards.length,
    cardsDue: countDueCards(signals, now),
    cardsLearned: cards.filter((c) => c.box >= 4).length,
  };
}

export function computeCoverage(
  stats: LeetCodeStats | null,
  progress: UserProgress,
): TopicCoverage[] {
  const leetcodeByTag = new Map(
    (stats?.topics ?? []).map((t) => [t.tagSlug, t.solved]),
  );

  return ROADMAP.map((step) => {
    // Tags overlap (a problem can be both "tree" and "binary-tree"), so take
    // the largest count rather than summing.
    const fromLeetCode = Math.max(
      0,
      ...step.leetcodeTags.map((t) => leetcodeByTag.get(t) ?? 0),
    );
    const fromApp = Math.max(
      0,
      ...step.appTopics.map((t) => progress.topicProgress[t]?.completed ?? 0),
    );
    // App progress is partly synced from LeetCode, so don't add the two.
    const solved = Math.max(fromLeetCode, fromApp);
    const status: TopicStatus =
      solved >= step.strongAt ? "strong" : solved > 0 ? "started" : "untouched";
    return { key: step.key, name: step.name, solved, status };
  });
}

const DIFFICULTY_FIT: Record<Level, Record<Difficulty, number>> = {
  Beginner: { easy: 2, medium: 1, hard: 0 },
  Intermediate: { easy: 1, medium: 2, hard: 0 },
  Advanced: { easy: 0, medium: 2, hard: 2 },
  Expert: { easy: 0, medium: 1, hard: 2 },
};

/** Extra score by difficulty for each "next-problem stretch" setting. */
const STRETCH_BONUS: Record<Stretch, Record<Difficulty, number>> = {
  balanced: { easy: 0, medium: 0, hard: 0 },
  "medium-stretch": { easy: 0, medium: 1, hard: 0 },
  "hard-prep": { easy: -1, medium: 0, hard: 3 },
};

export function recommendProblems(
  level: Level,
  coverage: TopicCoverage[],
  input: LearnerInput,
  count = 3,
): Recommendation[] {
  const problems = input.problems ?? allProblems;
  const recentSlugs = new Set(
    input.submissions.map((s) => s.titleSlug.toLowerCase()),
  );
  const nonStrong = coverage.filter((c) => c.status !== "strong");
  const next = nonStrong[0];
  const gapKeys = new Set(nonStrong.slice(0, 3).map((c) => c.key));
  const quizWeak = new Map(
    summarizePractice(
      input.signals ?? EMPTY_SIGNALS,
      input.now ?? Date.now(),
    ).weakTopics.map((t) => [t.key, t]),
  );
  const stepFor = (topic: TopicSlug) =>
    ROADMAP.find((s) => s.appTopics.includes(topic));

  return problems
    .filter((p) => {
      if (input.progress.problems[p.id]?.status === "completed") return false;
      const slug = slugFromUrl(p.leetcodeUrl);
      return !(slug && recentSlugs.has(slug));
    })
    .map((p) => {
      const steps = p.topics.map(stepFor).filter((s) => s !== undefined);
      const hitsNext = next && steps.some((s) => s.key === next.key);
      const gapStep = steps.find((s) => gapKeys.has(s.key));
      const weakStep = steps.find((s) => quizWeak.has(s.key));
      const score =
        (hitsNext ? 3 : 0) +
        (gapStep ? 2 : 0) +
        (weakStep ? 2 : 0) +
        DIFFICULTY_FIT[level][p.difficulty] +
        STRETCH_BONUS[input.stretch ?? "medium-stretch"][p.difficulty];
      const topicName =
        (hitsNext ? next.name : gapStep?.name) ?? steps[0]?.name;
      const why = hitsNext
        ? `practises ${next.name}, your next roadmap step`
        : gapStep
          ? `strengthens ${gapStep.name}, one of your gaps`
          : weakStep
            ? `${weakStep.name} quiz accuracy is only ${quizWeak.get(weakStep.key)!.accuracy}%, so more practice will help`
            : topicName
              ? `reinforces ${topicName}`
              : "broadens your practice";
      return {
        problem: p,
        score,
        reason: `${why}; ${difficultyNote(level, p.difficulty)}`,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(({ problem, reason }) => ({
      id: problem.id,
      title: problem.title,
      difficulty: problem.difficulty,
      url: problem.leetcodeUrl,
      reason,
    }));
}

function difficultyNote(level: Level, difficulty: Difficulty): string {
  const article = level === "Intermediate" || level === "Expert" ? "an" : "a";
  const fit = DIFFICULTY_FIT[level][difficulty];
  if (fit >= 2)
    return `${difficulty} suits ${article} ${level.toLowerCase()} level`;
  if (fit === 1) return `${difficulty}, a good stretch or refresher`;
  return difficulty === "easy"
    ? "easy, a quick warm-up on this topic"
    : `${difficulty}, a challenge to build up to`;
}

export function buildLearnerProfile(input: LearnerInput): LearnerProfile {
  const { stats, progress } = input;
  const hasLeetCode = stats !== null;
  const appProblems = Object.values(progress.problems);
  const appCompleted = appProblems.filter((p) => p.status === "completed");

  const totals = stats
    ? { ...stats.solved, solved: stats.solved.all }
    : {
        solved: appCompleted.length,
        ...countByDifficulty(
          appCompleted.map((p) => p.problemId),
          input.problems ?? allProblems,
        ),
      };

  const level = estimateLevel(totals, stats?.contest ?? null, hasLeetCode);
  const coverage = computeCoverage(stats, progress);
  const nonStrong = coverage.filter((c) => c.status !== "strong");

  return {
    hasLeetCode,
    level,
    totals,
    contest: stats?.contest ?? null,
    coverage,
    nextTopic: nonStrong[0] ?? null,
    strengths: coverage
      .filter((c) => c.status === "strong")
      .sort((a, b) => b.solved - a.solved)
      .slice(0, 3),
    gaps: nonStrong.slice(0, 3),
    activity: {
      leetcodeStreak: stats?.streak ?? null,
      leetcodeActiveDays: stats?.totalActiveDays ?? null,
      recentSolves: [...input.submissions]
        .sort((a, b) => b.solvedAt.localeCompare(a.solvedAt))
        .slice(0, 10)
        .map((s) => s.title),
      appCompleted: appCompleted.length,
      appAttempted: appProblems.length,
      appInProgress: appProblems.filter((p) => p.status === "in_progress")
        .length,
      hintsUsed: appProblems.reduce((n, p) => n + p.hintsUsed.length, 0),
      appStreak: progress.dayStreak,
    },
    languages: (stats?.languages ?? []).slice(0, 3).map((l) => l.name),
    practice: summarizePractice(
      input.signals ?? EMPTY_SIGNALS,
      input.now ?? Date.now(),
    ),
    recommendations: recommendProblems(level.label, coverage, input),
  };
}

function countByDifficulty(ids: string[], problems: Problem[]) {
  const counts = { easy: 0, medium: 0, hard: 0 };
  for (const id of ids) {
    const p = problems.find((x) => x.id === id);
    if (p) counts[p.difficulty]++;
  }
  return counts;
}

export const MAX_CONTEXT_CHARS = 4000;

/** Compact, plain-text summary of the profile for the AI system prompt. */
export function formatLearnerContext(
  profile: LearnerProfile,
  extraLines: string[] = [],
): string {
  const lines: string[] = [];
  const { totals, activity } = profile;

  lines.push(
    `Data sources: ${profile.hasLeetCode ? "LeetCode profile + this app" : "this app only (no LeetCode data shared)"}`,
  );
  lines.push(
    `Estimated level: ${profile.level.label} (${profile.level.reasons.join("; ")})`,
  );
  lines.push(
    `Solved: ${totals.solved} total (${totals.easy} easy, ${totals.medium} medium, ${totals.hard} hard)`,
  );
  if (profile.contest) {
    const top =
      profile.contest.topPercentage !== null
        ? `, top ${profile.contest.topPercentage}%`
        : "";
    lines.push(
      `Contests: rating ${profile.contest.rating}, ${profile.contest.attended} attended${top}`,
    );
  }
  if (profile.languages.length) {
    lines.push(`Languages: ${profile.languages.join(", ")}`);
  }

  lines.push("Roadmap coverage (in learning order):");
  for (const c of profile.coverage) {
    lines.push(`- ${c.name}: ${c.solved} solved, ${c.status}`);
  }
  if (profile.nextTopic) {
    lines.push(`Next roadmap topic: ${profile.nextTopic.name}`);
  }
  if (profile.strengths.length) {
    lines.push(`Strengths: ${profile.strengths.map((c) => c.name).join(", ")}`);
  }
  if (profile.gaps.length) {
    lines.push(`Gaps: ${profile.gaps.map((c) => c.name).join(", ")}`);
  }

  const act: string[] = [];
  if (activity.leetcodeStreak !== null) {
    act.push(
      `LeetCode streak ${activity.leetcodeStreak} days, ${activity.leetcodeActiveDays} active days this year`,
    );
  }
  act.push(
    `in this app: ${activity.appCompleted} completed, ${activity.appInProgress} in progress, ${activity.hintsUsed} hints used, ${activity.appStreak}-day streak`,
  );
  lines.push(`Activity: ${act.join("; ")}`);
  if (activity.recentSolves.length) {
    lines.push(`Recent accepted solves: ${activity.recentSolves.join(", ")}`);
  }

  const { practice } = profile;
  if (practice.quizAnswered || practice.cardsReviewed) {
    const parts: string[] = [];
    if (practice.quizAnswered) {
      parts.push(
        `quizzes: ${practice.quizAnswered} answered, ${practice.quizAccuracy}% correct`,
      );
    }
    if (practice.cardsReviewed) {
      parts.push(
        `flashcards: ${practice.cardsReviewed} reviewed, ${practice.cardsLearned} well learned, ${practice.cardsDue} due for review`,
      );
    }
    lines.push(`Practice: ${parts.join("; ")}`);
    const fmt = (t: QuizTopicSummary) =>
      `${t.name} (${t.accuracy}% over ${t.answered} answers)`;
    if (practice.weakTopics.length) {
      lines.push(`Quiz weak spots: ${practice.weakTopics.map(fmt).join(", ")}`);
    }
    if (practice.strongTopics.length) {
      lines.push(
        `Quiz strong spots: ${practice.strongTopics.map(fmt).join(", ")}`,
      );
    }
  }

  lines.push(...extraLines);

  if (profile.recommendations.length) {
    lines.push("Recommended next problems from this app's problem bank:");
    for (const r of profile.recommendations) {
      lines.push(
        `- ${r.title} (${r.difficulty})${r.url ? ` ${r.url}` : ""}: ${r.reason}`,
      );
    }
  }

  const text = lines.join("\n");
  return text.length > MAX_CONTEXT_CHARS
    ? `${text.slice(0, MAX_CONTEXT_CHARS - 1)}…`
    : text;
}
