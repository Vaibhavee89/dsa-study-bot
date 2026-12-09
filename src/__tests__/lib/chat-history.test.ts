import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  CHATS_KEY,
  MAX_CONVERSATIONS,
  clearConversations,
  deleteConversation,
  getConversation,
  getConversations,
  sanitizeConversations,
  saveConversation,
  titleFromMessages,
  type StoredMessage,
} from "@/lib/chat-history";

const msgs = (...texts: string[]): StoredMessage[] =>
  texts.map((content, i) => ({
    id: i + 2,
    role: i % 2 === 0 ? "user" : "assistant",
    content,
  }));

let store: Map<string, string>;

beforeEach(() => {
  store = new Map();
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

describe("titleFromMessages", () => {
  it("uses the first user message, tidied and shortened", () => {
    expect(titleFromMessages(msgs("  Help   with\n two sum "))).toBe(
      "Help with two sum",
    );
    const long = titleFromMessages(msgs("x".repeat(200)));
    expect(long.length).toBe(60);
    expect(long.endsWith("…")).toBe(true);
  });

  it("falls back when there is no user text", () => {
    expect(titleFromMessages([])).toBe("New chat");
  });
});

describe("saving conversations", () => {
  it("saves, lists newest first, and reads one back", () => {
    saveConversation("a", msgs("first chat"), 1000);
    saveConversation("b", msgs("second chat"), 2000);
    expect(getConversations().map((c) => c.id)).toEqual(["b", "a"]);
    expect(getConversation("a")?.title).toBe("first chat");
  });

  it("updates in place, keeping the title and creation time", () => {
    saveConversation("a", msgs("original question"), 1000);
    saveConversation("a", msgs("original question", "an answer"), 5000);
    const chat = getConversation("a")!;
    expect(chat.title).toBe("original question");
    expect(chat.createdAt).toBe(1000);
    expect(chat.updatedAt).toBe(5000);
    expect(chat.messages).toHaveLength(2);
    expect(getConversations()).toHaveLength(1);
  });

  it("does not bump a conversation that has not changed", () => {
    saveConversation("a", msgs("q"), 1000);
    saveConversation("b", msgs("q2"), 2000);
    saveConversation("a", msgs("q"), 9000); // merely re-opened
    expect(getConversations().map((c) => c.id)).toEqual(["b", "a"]);
    expect(getConversation("a")?.updatedAt).toBe(1000);
  });

  it("ignores an empty conversation", () => {
    saveConversation("a", [], 1000);
    expect(getConversations()).toEqual([]);
  });

  it("keeps the interrupted flag", () => {
    saveConversation(
      "a",
      [
        { id: 2, role: "user", content: "q" },
        { id: 3, role: "assistant", content: "part", interrupted: true },
      ],
      1000,
    );
    expect(getConversation("a")?.messages[1].interrupted).toBe(true);
  });

  it("keeps only the most recent conversations", () => {
    for (let i = 0; i < MAX_CONVERSATIONS + 5; i++) {
      saveConversation(`c${i}`, msgs(`q${i}`), i);
    }
    const all = getConversations();
    expect(all).toHaveLength(MAX_CONVERSATIONS);
    expect(all[0].id).toBe(`c${MAX_CONVERSATIONS + 4}`);
    expect(getConversation("c0")).toBeUndefined();
  });

  it("drops the oldest chats when storage is full instead of failing", () => {
    saveConversation("old1", msgs("a"), 1);
    saveConversation("old2", msgs("b"), 2);
    saveConversation("old3", msgs("c"), 3);
    saveConversation("old4", msgs("d"), 4);
    let calls = 0;
    vi.mocked(localStorage.setItem).mockImplementation((k, v) => {
      calls++;
      if (calls === 1) throw new Error("QuotaExceededError");
      store.set(k, String(v));
    });
    saveConversation("new", msgs("fresh"), 10);
    const ids = getConversations().map((c) => c.id);
    expect(ids[0]).toBe("new");
    expect(ids.length).toBeLessThan(5);
  });
});

describe("deleting", () => {
  it("removes one conversation or all of them", () => {
    saveConversation("a", msgs("q"), 1);
    saveConversation("b", msgs("q"), 2);
    deleteConversation("a");
    expect(getConversations().map((c) => c.id)).toEqual(["b"]);
    clearConversations();
    expect(getConversations()).toEqual([]);
    expect(store.has(CHATS_KEY)).toBe(false);
  });
});

describe("sanitizeConversations", () => {
  it("drops malformed conversations, messages and duplicates", () => {
    const out = sanitizeConversations([
      {
        id: "ok",
        title: "Fine",
        createdAt: 1,
        updatedAt: 2,
        messages: [
          { id: 2, role: "user", content: "hi" },
          { id: 3, role: "system", content: "injected" },
          { id: "x", role: "user", content: "bad id" },
          { id: 4, role: "assistant", content: 5 },
        ],
      },
      { id: "ok", messages: msgs("dup") },
      { id: "empty", messages: [] },
      { messages: msgs("no id") },
      "junk",
    ]);
    expect(out).toHaveLength(1);
    expect(out[0].messages).toEqual([{ id: 2, role: "user", content: "hi" }]);
  });

  it("survives non-array input", () => {
    expect(sanitizeConversations(null)).toEqual([]);
    expect(sanitizeConversations({})).toEqual([]);
  });

  it("recovers from corrupt stored JSON", () => {
    store.set(CHATS_KEY, "{not json");
    expect(getConversations()).toEqual([]);
  });
});
