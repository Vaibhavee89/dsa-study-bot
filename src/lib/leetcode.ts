export interface LeetCodeStats {
  username: string;
  realName: string | null;
  avatar: string | null;
  ranking: number | null;
  solved: { all: number; easy: number; medium: number; hard: number };
  streak: number;
  totalActiveDays: number;
  /** Solved counts per LeetCode topic tag (e.g. "dynamic-programming"). */
  topics: { tagSlug: string; tagName: string; solved: number }[];
  contest: {
    rating: number;
    attended: number;
    /** Percentile, e.g. 12.5 means top 12.5%. */
    topPercentage: number | null;
  } | null;
  languages: { name: string; solved: number }[];
  fetchedAt: string;
}

export interface LeetCodeSubmission {
  title: string;
  titleSlug: string;
  /** ISO timestamp of the accepted submission. */
  solvedAt: string;
}

const USERNAME_KEY = "dsa-study-bot-leetcode-username";
const STATS_KEY = "dsa-study-bot-leetcode-stats";
const SUBMISSIONS_KEY = "dsa-study-bot-leetcode-submissions";
const SHARE_KEY = "dsa-study-bot-share-with-coach";
const CHANGE_EVENT = "dsa-study-bot-leetcode-change";

// LeetCode usernames: letters, digits, underscores and hyphens.
const USERNAME_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

/**
 * Accepts a bare username or a profile URL such as
 * https://leetcode.com/u/someone/ and returns the username, or null if invalid.
 */
export function parseLeetCodeUsername(input: string): string | null {
  const value = input.trim();
  if (!value) return null;

  const urlMatch = value.match(
    /^(?:https?:\/\/)?(?:www\.)?leetcode\.com\/(?:u\/)?([^/?#\s]+)\/?(?:[?#].*)?$/i,
  );
  const candidate = urlMatch ? urlMatch[1] : value;

  return USERNAME_PATTERN.test(candidate) ? candidate : null;
}

export function getLinkedUsername(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(USERNAME_KEY) ?? null;
  } catch {
    return null;
  }
}

export function linkLeetCodeAccount(username: string): void {
  localStorage.setItem(USERNAME_KEY, username);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function unlinkLeetCodeAccount(): void {
  localStorage.removeItem(USERNAME_KEY);
  localStorage.removeItem(STATS_KEY);
  localStorage.removeItem(SUBMISSIONS_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: caching is best-effort.
  }
}

/** Last fetched stats, cached so the chat can use them without refetching. */
export function getCachedStats(): LeetCodeStats | null {
  return readJson<LeetCodeStats>(STATS_KEY);
}

export function setCachedStats(stats: LeetCodeStats): void {
  writeJson(STATS_KEY, stats);
}

export function getCachedSubmissions(): LeetCodeSubmission[] {
  return readJson<LeetCodeSubmission[]>(SUBMISSIONS_KEY) ?? [];
}

export function setCachedSubmissions(submissions: LeetCodeSubmission[]): void {
  writeJson(SUBMISSIONS_KEY, submissions);
}

/**
 * Whether LeetCode stats may be included in AI chat requests.
 * On by default; the username itself is never sent.
 */
export function getShareWithCoach(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(SHARE_KEY) !== "false";
  } catch {
    return true;
  }
}

export function setShareWithCoach(share: boolean): void {
  localStorage.setItem(SHARE_KEY, String(share));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeToLeetCodeLink(callback: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export class LeetCodeError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function fetchLeetCodeStats(
  username: string,
): Promise<LeetCodeStats> {
  const response = await fetch(
    `/api/leetcode?username=${encodeURIComponent(username)}`,
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new LeetCodeError(
      data.error || "Could not fetch LeetCode stats",
      response.status,
    );
  }
  return data as LeetCodeStats;
}

export async function fetchLeetCodeSubmissions(
  username: string,
): Promise<LeetCodeSubmission[]> {
  const response = await fetch(
    `/api/leetcode/submissions?username=${encodeURIComponent(username)}`,
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new LeetCodeError(
      data.error || "Could not fetch LeetCode submissions",
      response.status,
    );
  }
  return data.submissions as LeetCodeSubmission[];
}
