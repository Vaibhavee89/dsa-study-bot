import { problems as allProblems } from "@/data/problems";
import type { Problem } from "@/data/types";
import { markCompletedFromSync } from "@/lib/progress";
import type { LeetCodeSubmission } from "@/lib/leetcode";

/** "https://leetcode.com/problems/two-sum/" -> "two-sum" */
export function slugFromUrl(url?: string): string | null {
  const match = url?.match(/leetcode\.com\/problems\/([^/?#]+)/i);
  return match ? match[1].toLowerCase() : null;
}

/**
 * Matches accepted LeetCode submissions to the app's problems by slug.
 * Each problem appears once, using its earliest accepted submission.
 */
export function matchSolvedProblems(
  submissions: LeetCodeSubmission[],
  problems: Problem[] = allProblems,
): { problem: Problem; solvedAt: string }[] {
  const bySlug = new Map<string, Problem>();
  for (const problem of problems) {
    const slug = slugFromUrl(problem.leetcodeUrl);
    if (slug) bySlug.set(slug, problem);
  }

  const matched = new Map<string, { problem: Problem; solvedAt: string }>();
  for (const submission of submissions) {
    const problem = bySlug.get(submission.titleSlug.toLowerCase());
    if (!problem) continue;
    const current = matched.get(problem.id);
    if (!current || submission.solvedAt < current.solvedAt) {
      matched.set(problem.id, { problem, solvedAt: submission.solvedAt });
    }
  }
  return [...matched.values()];
}

export interface SyncResult {
  /** Problems newly marked completed by this sync. */
  newlyCompleted: Problem[];
  /** Submissions that matched a problem in the app (new or already done). */
  matched: number;
  /** Accepted submissions fetched from LeetCode. */
  checked: number;
}

export function syncSolvedProblems(
  submissions: LeetCodeSubmission[],
  problems: Problem[] = allProblems,
): SyncResult {
  const matched = matchSolvedProblems(submissions, problems);
  const newlyCompleted = matched
    .filter(({ problem, solvedAt }) =>
      markCompletedFromSync(problem.id, problem.topics, solvedAt),
    )
    .map(({ problem }) => problem);
  return {
    newlyCompleted,
    matched: matched.length,
    checked: submissions.length,
  };
}
