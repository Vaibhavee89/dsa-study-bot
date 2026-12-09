import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  parseLeetCodeUsername,
  getLinkedUsername,
  linkLeetCodeAccount,
  unlinkLeetCodeAccount,
  subscribeToLeetCodeLink,
  fetchLeetCodeStats,
  LeetCodeError,
} from "@/lib/leetcode";

describe("parseLeetCodeUsername", () => {
  it("accepts a bare username", () => {
    expect(parseLeetCodeUsername("  neal_wu-1 ")).toBe("neal_wu-1");
  });

  it("extracts the username from profile URLs", () => {
    expect(parseLeetCodeUsername("https://leetcode.com/u/someone/")).toBe(
      "someone",
    );
    expect(parseLeetCodeUsername("leetcode.com/someone?tab=a")).toBe("someone");
    expect(parseLeetCodeUsername("https://www.leetcode.com/u/a_b")).toBe("a_b");
  });

  it("rejects empty, malformed, or unsafe input", () => {
    expect(parseLeetCodeUsername("")).toBeNull();
    expect(parseLeetCodeUsername("has space")).toBeNull();
    expect(parseLeetCodeUsername("a/b")).toBeNull();
    expect(parseLeetCodeUsername("x".repeat(41))).toBeNull();
    expect(parseLeetCodeUsername("https://evil.com/u/someone")).toBeNull();
  });
});

describe("linked account storage", () => {
  beforeEach(() => {
    // The shared test setup stubs localStorage with no-op mocks; back them
    // with an in-memory store for these tests.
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

  it("links, reads and unlinks", () => {
    expect(getLinkedUsername()).toBeNull();
    linkLeetCodeAccount("someone");
    expect(getLinkedUsername()).toBe("someone");
    unlinkLeetCodeAccount();
    expect(getLinkedUsername()).toBeNull();
  });

  it("notifies subscribers on change", () => {
    const cb = vi.fn();
    const unsubscribe = subscribeToLeetCodeLink(cb);
    linkLeetCodeAccount("someone");
    unlinkLeetCodeAccount();
    expect(cb).toHaveBeenCalledTimes(2);
    unsubscribe();
    linkLeetCodeAccount("someone");
    expect(cb).toHaveBeenCalledTimes(2);
  });
});

describe("fetchLeetCodeStats", () => {
  it("returns stats on success", async () => {
    const stats = { username: "someone" };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => stats }),
    );
    await expect(fetchLeetCodeStats("someone")).resolves.toEqual(stats);
    expect(fetch).toHaveBeenCalledWith("/api/leetcode?username=someone");
  });

  it("throws a LeetCodeError with the server message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ error: "No LeetCode user" }),
      }),
    );
    await expect(fetchLeetCodeStats("nobody")).rejects.toMatchObject({
      message: "No LeetCode user",
      status: 404,
    });
    await expect(fetchLeetCodeStats("nobody")).rejects.toBeInstanceOf(
      LeetCodeError,
    );
  });
});
