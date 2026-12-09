import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  BOX_INTERVAL_DAYS,
  clearStudySignals,
  countDueCards,
  getStudySignals,
  nextCardState,
  recordCardReview,
  recordQuizAnswer,
  sanitizeSignals,
  selectFlashcards,
  type StudySignals,
} from "@/lib/study-signals";
import { resetProgress } from "@/lib/progress";
import type { Flashcard } from "@/data/flashcards";

const DAY = 24 * 60 * 60 * 1000;

const card = (id: string, topic = "arrays"): Flashcard =>
  ({ id, topic, front: id, back: id, difficulty: "easy" }) as Flashcard;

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

describe("quiz signals", () => {
  it("accumulates answered and correct counts per topic", () => {
    recordQuizAnswer("graph", true, 1000);
    recordQuizAnswer("graph", false, 2000);
    recordQuizAnswer("stack", true, 3000);
    expect(getStudySignals().quiz).toEqual({
      graph: { answered: 2, correct: 1, lastAt: 2000 },
      stack: { answered: 1, correct: 1, lastAt: 3000 },
    });
  });
});

describe("Leitner scheduling", () => {
  it("moves up a box on good and schedules further out", () => {
    const first = nextCardState(undefined, "good", 0);
    expect(first.box).toBe(2);
    expect(first.due).toBe(BOX_INTERVAL_DAYS[2] * DAY);
    const second = nextCardState(first, "good", 0);
    expect(second.box).toBe(3);
    expect(second.due).toBe(3 * DAY);
    expect(second.reviews).toBe(2);
  });

  it("caps at the top box and resets to box 1 on again", () => {
    let state = nextCardState(undefined, "good", 0);
    for (let i = 0; i < 10; i++) state = nextCardState(state, "good", 0);
    expect(state.box).toBe(5);
    const reset = nextCardState(state, "again", 5000);
    expect(reset.box).toBe(1);
    expect(reset.due).toBe(5000); // due straight away
  });

  it("persists reviews", () => {
    recordCardReview("c1", "good", 0);
    expect(getStudySignals().cards.c1.box).toBe(2);
  });
});

describe("selectFlashcards", () => {
  const cards = [card("a"), card("b"), card("c"), card("d", "stack")];
  const signals: StudySignals = {
    quiz: {},
    cards: {
      a: { box: 2, due: 100, reviews: 1, lastAt: 0 }, // overdue
      b: { box: 3, due: 5 * DAY, reviews: 1, lastAt: 0 }, // not due yet
    },
  };
  const noShuffle = () => 0.999;

  it("puts due cards first, then new cards, then not-yet-due", () => {
    const ids = selectFlashcards({
      count: 10,
      signals,
      now: DAY,
      rand: noShuffle,
      cards,
    }).map((c) => c.id);
    expect(ids[0]).toBe("a");
    expect(ids.at(-1)).toBe("b");
    expect(new Set(ids.slice(1, 3))).toEqual(new Set(["c", "d"]));
  });

  it("filters by topic and respects the count", () => {
    expect(
      selectFlashcards({ count: 10, topic: "stack", signals, cards }).map(
        (c) => c.id,
      ),
    ).toEqual(["d"]);
    expect(
      selectFlashcards({ count: 2, signals, now: DAY, cards }),
    ).toHaveLength(2);
  });

  it("counts only reviewed cards that are due", () => {
    expect(countDueCards(signals, DAY, cards)).toBe(1);
    expect(countDueCards(signals, 6 * DAY, cards)).toBe(2);
    expect(countDueCards({ quiz: {}, cards: {} }, DAY, cards)).toBe(0);
  });
});

describe("sanitizeSignals", () => {
  it("drops malformed entries and keeps valid ones", () => {
    const out = sanitizeSignals({
      quiz: {
        good: { answered: 4, correct: 3, lastAt: 1 },
        impossible: { answered: 1, correct: 5 },
        junk: "nope",
        negative: { answered: -1, correct: 0 },
      },
      cards: {
        ok: { box: 3, due: 10, reviews: 2, lastAt: 1 },
        badBox: { box: 9, due: 10 },
        noDue: { box: 2 },
      },
    });
    expect(Object.keys(out.quiz)).toEqual(["good"]);
    expect(Object.keys(out.cards)).toEqual(["ok"]);
  });

  it("survives non-object input", () => {
    expect(sanitizeSignals(null)).toEqual({ quiz: {}, cards: {} });
    expect(sanitizeSignals("x")).toEqual({ quiz: {}, cards: {} });
  });
});

describe("clearing", () => {
  it("is wiped by clearStudySignals and by resetProgress", () => {
    recordQuizAnswer("graph", true);
    clearStudySignals();
    expect(getStudySignals().quiz).toEqual({});
    recordQuizAnswer("graph", true);
    resetProgress();
    expect(getStudySignals().quiz).toEqual({});
  });
});
