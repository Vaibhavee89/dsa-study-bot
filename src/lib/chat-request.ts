export const MAX_BODY_CHARS = 120_000;
export const MAX_MESSAGES = 30;
export const MAX_MESSAGE_CHARS = 8000;

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type ValidationResult =
  | { ok: true; messages: ChatMessage[] }
  | { ok: false; error: string };

/**
 * Validates the untrusted messages array. Only user/assistant roles are
 * accepted (a client must never be able to inject a system message), content
 * must be bounded text, and only the most recent messages are kept.
 */
export function validateMessages(input: unknown): ValidationResult {
  if (!Array.isArray(input) || input.length === 0) {
    return { ok: false, error: "Messages array is required" };
  }

  const messages: ChatMessage[] = [];
  for (const raw of input.slice(-MAX_MESSAGES)) {
    const msg = raw as { role?: unknown; content?: unknown } | null;
    if (!msg || (msg.role !== "user" && msg.role !== "assistant")) {
      return {
        ok: false,
        error: "Each message needs a user or assistant role",
      };
    }
    if (typeof msg.content !== "string" || !msg.content.trim()) {
      return { ok: false, error: "Each message needs non-empty text" };
    }
    if (msg.content.length > MAX_MESSAGE_CHARS) {
      return {
        ok: false,
        error: `Messages are limited to ${MAX_MESSAGE_CHARS} characters`,
      };
    }
    messages.push({ role: msg.role, content: msg.content });
  }

  if (messages[messages.length - 1].role !== "user") {
    return { ok: false, error: "The last message must be from the user" };
  }
  return { ok: true, messages };
}
