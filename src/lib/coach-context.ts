import {
  getCachedStats,
  getCachedSubmissions,
  getLinkedUsername,
  getShareWithCoach,
} from "@/lib/leetcode";
import {
  buildLearnerProfile,
  formatLearnerContext,
} from "@/lib/learner-profile";
import { getPreferences } from "@/lib/preferences";
import { getProgress } from "@/lib/progress";
import { getStudySignals } from "@/lib/study-signals";

/**
 * Builds the learner summary sent with chat messages, from data already in
 * this browser. LeetCode data is included only when an account is linked and
 * sharing is on. The username is never included.
 */
export function getLearnerContextForChat(): string {
  const shareLeetCode = getLinkedUsername() !== null && getShareWithCoach();
  const profile = buildLearnerProfile({
    stats: shareLeetCode ? getCachedStats() : null,
    submissions: shareLeetCode ? getCachedSubmissions() : [],
    progress: getProgress(),
    stretch: getPreferences().stretch,
    signals: getStudySignals(),
  });
  return formatLearnerContext(profile);
}
