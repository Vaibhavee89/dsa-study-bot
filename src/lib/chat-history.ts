/**
 * Saved conversations, kept in this browser only. The greeting is UI-only and
 * is never stored; it is added back when a conversation is opened.
 */

export interface StoredMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  /** The reply stopped before it finished; the text is partial. */
  interrupted?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: StoredMessage[];
}

export const CHATS_KEY = "dsa-study-bot-chats";
export const CHATS_CHANGE_EVENT = "dsa-study-bot-chats-change";

export const MAX_CONVERSATIONS = 30;
export const MAX_STORED_MESSAGES = 200;
const MAX_CONTENT_CHARS = 20_000;
const MAX_TITLE_CHARS = 60;

export const EMPTY_CONVERSATIONS: Conversation[] = [];

/** The first user message, shortened, makes a readable title. */
export function titleFromMessages(messages: StoredMessage[]): string {
  const first = messages.find((m) => m.role === "user")?.content ?? "";
  const clean = first.replace(/\s+/g, " ").trim();
  if (!clean) return "New chat";
  return clean.length > MAX_TITLE_CHARS
    ? `${clean.slice(0, MAX_TITLE_CHARS - 1).trimEnd()}…`
    : clean;
}

const finite = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

function sanitizeMessages(input: unknown): StoredMessage[] {
  if (!Array.isArray(input)) return [];
  const out: StoredMessage[] = [];
  for (const raw of input.slice(-MAX_STORED_MESSAGES)) {
    const m = (raw ?? {}) as Record<string, unknown>;
    const id = finite(m.id);
    if (
      id === null ||
      (m.role !== "user" && m.role !== "assistant") ||
      typeof m.content !== "string"
    ) {
      continue;
    }
    out.push({
      id,
      role: m.role,
      content: m.content.slice(0, MAX_CONTENT_CHARS),
      ...(m.interrupted === true ? { interrupted: true } : {}),
    });
  }
  return out;
}

/** Validates untrusted stored data; newest conversation first. */
export function sanitizeConversations(input: unknown): Conversation[] {
  if (!Array.isArray(input)) return [];
  const out: Conversation[] = [];
  const seen = new Set<string>();
  for (const raw of input) {
    const c = (raw ?? {}) as Record<string, unknown>;
    if (typeof c.id !== "string" || !c.id || seen.has(c.id)) continue;
    const messages = sanitizeMessages(c.messages);
    if (messages.length === 0) continue;
    seen.add(c.id);
    const createdAt = finite(c.createdAt) ?? 0;
    out.push({
      id: c.id.slice(0, 100),
      title:
        typeof c.title === "string" && c.title.trim()
          ? c.title.slice(0, MAX_TITLE_CHARS)
          : titleFromMessages(messages),
      createdAt,
      updatedAt: finite(c.updatedAt) ?? createdAt,
      messages,
    });
  }
  return out
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_CONVERSATIONS);
}

// useSyncExternalStore needs a stable snapshot, so cache by the stored string.
let cachedRaw: string | null | undefined;
let cachedValue: Conversation[] = EMPTY_CONVERSATIONS;

export function getConversations(): Conversation[] {
  if (typeof window === "undefined") return EMPTY_CONVERSATIONS;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(CHATS_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try {
    cachedValue = raw
      ? sanitizeConversations(JSON.parse(raw))
      : EMPTY_CONVERSATIONS;
  } catch {
    cachedValue = EMPTY_CONVERSATIONS;
  }
  return cachedValue;
}

function write(conversations: Conversation[]): void {
  let list = conversations;
  // If storage is full, drop the oldest conversations until it fits.
  for (;;) {
    try {
      localStorage.setItem(CHATS_KEY, JSON.stringify(list));
      break;
    } catch {
      if (list.length <= 1) break;
      list = list.slice(0, Math.ceil(list.length / 2));
    }
  }
  window.dispatchEvent(new Event(CHATS_CHANGE_EVENT));
}

export function getConversation(id: string): Conversation | undefined {
  return getConversations().find((c) => c.id === id);
}

/**
 * Creates or updates a conversation. Nothing is saved for an empty message
 * list, and an unchanged conversation is left alone so that merely opening
 * it does not move it to the top of the list.
 */
export function saveConversation(
  id: string,
  messages: StoredMessage[],
  now = Date.now(),
): void {
  const clean = sanitizeMessages(messages);
  if (clean.length === 0) return;

  const all = getConversations();
  const existing = all.find((c) => c.id === id);
  if (existing && JSON.stringify(existing.messages) === JSON.stringify(clean)) {
    return;
  }

  const next: Conversation = {
    id,
    title: existing?.title ?? titleFromMessages(clean),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    messages: clean,
  };
  write([next, ...all.filter((c) => c.id !== id)].slice(0, MAX_CONVERSATIONS));
}

export function deleteConversation(id: string): void {
  write(getConversations().filter((c) => c.id !== id));
}

export function clearConversations(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(CHATS_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(CHATS_CHANGE_EVENT));
}

export function subscribeConversations(callback: () => void): () => void {
  window.addEventListener(CHATS_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHATS_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function newConversationId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
