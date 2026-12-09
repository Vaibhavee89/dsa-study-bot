import {
  getCachedStats,
  getCachedSubmissions,
  getLinkedUsername,
  getShareWithCoach,
} from "@/lib/leetcode";
import {
  buildLearnerProfile,
  formatLearnerContext,
  type LearnerInput,
} from "@/lib/learner-profile";
import { getPreferences } from "@/lib/preferences";
import { getProgress } from "@/lib/progress";
import { EMPTY_SIGNALS, getStudySignals } from "@/lib/study-signals";
import { evaluatePlan, getStudyPlan, planContextLines } from "@/lib/study-plan";

/**
 * Gathers the learner's data from this browser. LeetCode data is included
 * only when an account is linked and sharing is on.
 */
export function getLearnerInput(): LearnerInput {
  const shareLeetCode = getLinkedUsername() !== null && getShareWithCoach();
  return {
    stats: shareLeetCode ? getCachedStats() : null,
    submissions: shareLeetCode ? getCachedSubmissions() : [],
    progress: getProgress(),
    stretch: getPreferences().stretch,
    signals: getStudySignals(),
  };
}

/**
 * Builds the learner summary sent with chat messages, from data already in
 * this browser. The username is never included.
 */
export function getLearnerContextForChat(): string {
  const input = getLearnerInput();
  const profile = buildLearnerProfile(input);
  const plan = getStudyPlan();
  const extra = plan
    ? planContextLines(
        plan,
        evaluatePlan(plan, {
          progress: input.progress,
          coverage: profile.coverage,
          signals: input.signals ?? EMPTY_SIGNALS,
        }),
      )
    : [];
  return formatLearnerContext(profile, extra);
}
