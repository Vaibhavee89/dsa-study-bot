export interface LeetCodeStats {
  username: string;
  realName: string | null;
  avatar: string | null;
  ranking: number | null;
  solved: { all: number; easy: number; medium: number; hard: number };
  streak: number;
  totalActiveDays: number;
  fetchedAt: string;
}

export interface LeetCodeSubmission {
  title: string;
  titleSlug: string;
  /** ISO timestamp of the accepted submission. */
  solvedAt: string;
}

const USERNAME_KEY = "dsa-study-bot-leetcode-username";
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
