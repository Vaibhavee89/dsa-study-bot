import { describe, it, expect, beforeEach, vi } from "vitest";
import { getLearnerContextForChat } from "@/lib/coach-context";
import { recordQuizAnswer } from "@/lib/study-signals";
import {
  getShareWithCoach,
  linkLeetCodeAccount,
  setCachedStats,
  setCachedSubmissions,
  setShareWithCoach,
  unlinkLeetCodeAccount,
  getCachedStats,
  type LeetCodeStats,
} from "@/lib/leetcode";

const stats: LeetCodeStats = {
  username: "secret_user",
  realName: "Secret Name",
  avatar: null,
  ranking: 5,
  solved: { all: 250, easy: 80, medium: 140, hard: 30 },
  streak: 2,
  totalActiveDays: 100,
  topics: [{ tagSlug: "array", tagName: "Array", solved: 90 }],
  contest: null,
  languages: [],
  fetchedAt: "2026-12-01T00:00:00.000Z",
};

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

describe("getLearnerContextForChat", () => {
  it("includes LeetCode data when linked and sharing is on (default)", () => {
    linkLeetCodeAccount("secret_user");
    setCachedStats(stats);
    expect(getShareWithCoach()).toBe(true);
    const text = getLearnerContextForChat();
    expect(text).toMatch(/LeetCode profile \+ this app/);
    expect(text).toMatch(/250 total/);
  });

  it("never includes the username or real name", () => {
    linkLeetCodeAccount("secret_user");
    setCachedStats(stats);
    const text = getLearnerContextForChat();
    expect(text).not.toContain("secret_user");
    expect(text).not.toContain("Secret Name");
  });

  it("excludes LeetCode data when sharing is turned off", () => {
    linkLeetCodeAccount("secret_user");
    setCachedStats(stats);
    setCachedSubmissions([
      { title: "Two Sum", titleSlug: "two-sum", solvedAt: "2026-11-01" },
    ]);
    setShareWithCoach(false);
    const text = getLearnerContextForChat();
    expect(text).toMatch(/this app only/);
    expect(text).not.toMatch(/250 total/);
    expect(text).not.toMatch(/Recent accepted solves/);
  });

  it("excludes cached stats once the account is unlinked", () => {
    linkLeetCodeAccount("secret_user");
    setCachedStats(stats);
    unlinkLeetCodeAccount();
    expect(getCachedStats()).toBeNull();
    expect(getLearnerContextForChat()).toMatch(/this app only/);
  });
});

describe("study signals in the coach context", () => {
  it("includes quiz results recorded in this browser", () => {
    for (let i = 0; i < 4; i++) recordQuizAnswer("graph", false);
    const text = getLearnerContextForChat();
    expect(text).toMatch(/Quiz weak spots: Graphs \(0% over 4 answers\)/);
  });
});
