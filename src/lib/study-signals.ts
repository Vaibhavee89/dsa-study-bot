import { flashcards as allFlashcards, type Flashcard } from "@/data/flashcards";

/**
 * Practice signals gathered from quizzes and flashcards. They stay in this
 * browser and feed the coach: quiz accuracy shows weak topics, and flashcard
 * reviews are scheduled with a simple Leitner (spaced repetition) system.
 */

export interface QuizTopicStats {
  answered: number;
  correct: number;
  lastAt: number;
}

export interface CardState {
  /** Leitner box, 1 (new/forgotten) to 5 (well learned). */
  box: number;
  /** Epoch ms when the card is next due for review. */
  due: number;
  reviews: number;
  lastAt: number;
}

export interface StudySignals {
  quiz: Record<string, QuizTopicStats>;
  cards: Record<string, CardState>;
}

export const EMPTY_SIGNALS: StudySignals = { quiz: {}, cards: {} };

export const STUDY_SIGNALS_KEY = "dsa-study-bot-study-signals";
export const STUDY_SIGNALS_CHANGE_EVENT = "dsa-study-bot-study-signals-change";

const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_BOX = 5;
/** Days until a card is due again, by box. Box 1 comes straight back. */
export const BOX_INTERVAL_DAYS: Record<number, number> = {
  1: 0,
  2: 1,
  3: 3,
  4: 7,
  5: 14,
};

const MAX_ENTRIES = 500;

const num = (v: unknown, min = 0): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= min ? v : null;

/** Validates untrusted stored data into well-formed signals. */
export function sanitizeSignals(input: unknown): StudySignals {
  const raw =
    input && typeof input === "object"
      ? (input as Record<string, unknown>)
      : {};
  const out: StudySignals = { quiz: {}, cards: {} };

  const quiz =
    raw.quiz && typeof raw.quiz === "object"
      ? Object.entries(raw.quiz as Record<string, unknown>)
      : [];
  for (const [topic, value] of quiz.slice(0, MAX_ENTRIES)) {
    const v = (value ?? {}) as Record<string, unknown>;
    const answered = num(v.answered);
    const correct = num(v.correct);
    if (answered === null || correct === null || correct > answered) continue;
    out.quiz[topic] = { answered, correct, lastAt: num(v.lastAt) ?? 0 };
  }

  const cards =
    raw.cards && typeof raw.cards === "object"
      ? Object.entries(raw.cards as Record<string, unknown>)
      : [];
  for (const [id, value] of cards.slice(0, MAX_ENTRIES)) {
    const v = (value ?? {}) as Record<string, unknown>;
    const box = num(v.box, 1);
    const due = num(v.due);
    if (box === null || due === null || box > MAX_BOX) continue;
    out.cards[id] = {
      box: Math.floor(box),
      due,
      reviews: num(v.reviews) ?? 0,
      lastAt: num(v.lastAt) ?? 0,
    };
  }
  return out;
}

// useSyncExternalStore needs a stable snapshot, so cache by the stored string.
let cachedRaw: string | null | undefined;
let cachedValue: StudySignals = EMPTY_SIGNALS;

export function getStudySignals(): StudySignals {
  if (typeof window === "undefined") return EMPTY_SIGNALS;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STUDY_SIGNALS_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try {
    cachedValue = raw ? sanitizeSignals(JSON.parse(raw)) : EMPTY_SIGNALS;
  } catch {
    cachedValue = EMPTY_SIGNALS;
  }
  return cachedValue;
}

function save(next: StudySignals): void {
  try {
    localStorage.setItem(STUDY_SIGNALS_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable: the signal just won't persist.
  }
  window.dispatchEvent(new Event(STUDY_SIGNALS_CHANGE_EVENT));
}

export function subscribeStudySignals(callback: () => void): () => void {
  window.addEventListener(STUDY_SIGNALS_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(STUDY_SIGNALS_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function clearStudySignals(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STUDY_SIGNALS_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(STUDY_SIGNALS_CHANGE_EVENT));
}

export function recordQuizAnswer(
  topic: string,
  correct: boolean,
  now = Date.now(),
): void {
  const signals = getStudySignals();
  const prev = signals.quiz[topic] ?? { answered: 0, correct: 0, lastAt: 0 };
  save({
    ...signals,
    quiz: {
      ...signals.quiz,
      [topic]: {
        answered: prev.answered + 1,
        correct: prev.correct + (correct ? 1 : 0),
        lastAt: now,
      },
    },
  });
}

/** Leitner step: "good" moves up a box, "again" sends the card back to box 1. */
export function nextCardState(
  prev: CardState | undefined,
  rating: "again" | "good",
  now: number,
): CardState {
  const box = rating === "good" ? Math.min((prev?.box ?? 1) + 1, MAX_BOX) : 1;
  return {
    box,
    due: now + BOX_INTERVAL_DAYS[box] * DAY_MS,
    reviews: (prev?.reviews ?? 0) + 1,
    lastAt: now,
  };
}

export function recordCardReview(
  cardId: string,
  rating: "again" | "good",
  now = Date.now(),
): void {
  const signals = getStudySignals();
  save({
    ...signals,
    cards: {
      ...signals.cards,
      [cardId]: nextCardState(signals.cards[cardId], rating, now),
    },
  });
}

function shuffle<T>(items: T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Picks cards for a review session: cards that are due come first (most
 * overdue first), then cards never seen, then cards not yet due.
 */
export function selectFlashcards({
  count,
  topic,
  signals = getStudySignals(),
  now = Date.now(),
  rand = Math.random,
  cards = allFlashcards,
}: {
  count: number;
  topic?: string;
  signals?: StudySignals;
  now?: number;
  rand?: () => number;
  cards?: Flashcard[];
}): Flashcard[] {
  const pool = topic ? cards.filter((c) => c.topic === topic) : cards;
  const due: Flashcard[] = [];
  const fresh: Flashcard[] = [];
  const later: Flashcard[] = [];
  for (const card of pool) {
    const state = signals.cards[card.id];
    if (!state) fresh.push(card);
    else if (state.due <= now) due.push(card);
    else later.push(card);
  }
  due.sort((a, b) => signals.cards[a.id].due - signals.cards[b.id].due);
  return [...due, ...shuffle(fresh, rand), ...shuffle(later, rand)].slice(
    0,
    count,
  );
}

export function countDueCards(
  signals: StudySignals,
  now = Date.now(),
  cards: Flashcard[] = allFlashcards,
): number {
  return cards.filter((c) => {
    const state = signals.cards[c.id];
    return state !== undefined && state.due <= now;
  }).length;
}
