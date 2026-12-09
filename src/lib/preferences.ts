export const LANGUAGES = {
  python: "Python 3",
  cpp: "C++",
  java: "Java",
  ts: "TypeScript",
} as const;

export const STRETCH_MODES = {
  balanced: "Balanced mix",
  "medium-stretch": "Medium stretch",
  "hard-prep": "Hard interview prep",
} as const;

export type Language = keyof typeof LANGUAGES;
export type Stretch = keyof typeof STRETCH_MODES;

export interface Preferences {
  /** Guide with hints instead of full solutions. */
  strictNoSpoiler: boolean;
  /** Include Big-O targets in recommendations. */
  showComplexity: boolean;
  /** Used for syntax references and short snippets. */
  language: Language;
  /** How challenging suggested next problems should be. */
  stretch: Stretch;
}

export const DEFAULT_PREFERENCES: Preferences = {
  strictNoSpoiler: true,
  showComplexity: true,
  language: "python",
  stretch: "medium-stretch",
};

const STORAGE_KEY = "dsa-study-bot-preferences";
const CHANGE_EVENT = "dsa-study-bot-preferences-change";

/**
 * Validates untrusted input (localStorage or a request body) into a full
 * Preferences object. Unknown or invalid fields fall back to the defaults.
 */
export function sanitizePreferences(input: unknown): Preferences {
  const raw =
    input && typeof input === "object"
      ? (input as Record<string, unknown>)
      : {};
  const d = DEFAULT_PREFERENCES;
  return {
    strictNoSpoiler:
      typeof raw.strictNoSpoiler === "boolean"
        ? raw.strictNoSpoiler
        : d.strictNoSpoiler,
    showComplexity:
      typeof raw.showComplexity === "boolean"
        ? raw.showComplexity
        : d.showComplexity,
    language:
      typeof raw.language === "string" && Object.hasOwn(LANGUAGES, raw.language)
        ? (raw.language as Language)
        : d.language,
    stretch:
      typeof raw.stretch === "string" &&
      Object.hasOwn(STRETCH_MODES, raw.stretch)
        ? (raw.stretch as Stretch)
        : d.stretch,
  };
}

// useSyncExternalStore needs a stable snapshot, so cache by the stored string.
let cachedRaw: string | null | undefined;
let cachedValue: Preferences = DEFAULT_PREFERENCES;

export function getPreferences(): Preferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try {
    cachedValue = raw
      ? sanitizePreferences(JSON.parse(raw))
      : DEFAULT_PREFERENCES;
  } catch {
    cachedValue = DEFAULT_PREFERENCES;
  }
  return cachedValue;
}

export function setPreferences(update: Partial<Preferences>): void {
  const next = sanitizePreferences({ ...getPreferences(), ...update });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable: the change just won't persist.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribePreferences(callback: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
