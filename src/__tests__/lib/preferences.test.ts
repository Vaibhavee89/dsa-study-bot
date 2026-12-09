import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  DEFAULT_PREFERENCES,
  getPreferences,
  sanitizePreferences,
  setPreferences,
  subscribePreferences,
} from "@/lib/preferences";

describe("sanitizePreferences", () => {
  it("returns defaults for missing or junk input", () => {
    expect(sanitizePreferences(undefined)).toEqual(DEFAULT_PREFERENCES);
    expect(sanitizePreferences("nope")).toEqual(DEFAULT_PREFERENCES);
    expect(sanitizePreferences(null)).toEqual(DEFAULT_PREFERENCES);
  });

  it("keeps valid fields and replaces invalid ones", () => {
    expect(
      sanitizePreferences({
        strictNoSpoiler: false,
        showComplexity: "yes",
        language: "cpp",
        stretch: "extreme",
        extra: "ignored",
      }),
    ).toEqual({
      strictNoSpoiler: false,
      showComplexity: DEFAULT_PREFERENCES.showComplexity,
      language: "cpp",
      stretch: DEFAULT_PREFERENCES.stretch,
    });
  });

  it("does not trust inherited keys as languages", () => {
    expect(sanitizePreferences({ language: "toString" }).language).toBe(
      DEFAULT_PREFERENCES.language,
    );
  });
});

describe("stored preferences", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.mocked(localStorage.getItem).mockImplementation(
      (k) => store.get(k) ?? null,
    );
    vi.mocked(localStorage.setItem).mockImplementation((k, v) => {
      store.set(k, String(v));
    });
  });

  it("starts with defaults, persists changes, and merges updates", () => {
    expect(getPreferences()).toEqual(DEFAULT_PREFERENCES);
    setPreferences({ language: "java" });
    setPreferences({ strictNoSpoiler: false });
    expect(getPreferences()).toEqual({
      ...DEFAULT_PREFERENCES,
      language: "java",
      strictNoSpoiler: false,
    });
  });

  it("returns a stable object until something changes", () => {
    const a = getPreferences();
    expect(getPreferences()).toBe(a);
    setPreferences({ showComplexity: false });
    expect(getPreferences()).not.toBe(a);
  });

  it("notifies subscribers", () => {
    const cb = vi.fn();
    const unsubscribe = subscribePreferences(cb);
    setPreferences({ stretch: "hard-prep" });
    expect(cb).toHaveBeenCalledTimes(1);
    unsubscribe();
    setPreferences({ stretch: "balanced" });
    expect(cb).toHaveBeenCalledTimes(1);
  });
});
