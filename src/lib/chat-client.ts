export interface ChatPayload {
  messages: { role: "user" | "assistant"; content: string }[];
  learnerContext?: string;
  preferences?: unknown;
}

export const CHAT_ERROR_MESSAGE =
  "I encountered an error while processing your request. Please try again later.";

/**
 * Posts to /api/chat and reads the streamed reply, calling onText with the
 * full text so far after every chunk. Rejects with the server's message on
 * HTTP errors (for example when rate limited).
 */
export async function streamChat(
  payload: ChatPayload,
  onText: (textSoFar: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok || !response.body) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || "Failed to get response");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    onText(text);
  }
  text += decoder.decode();
  if (!text.trim()) throw new Error("No response content");
  onText(text);
  return text;
}
