/**
 * Converts a Groq/OpenAI-style server-sent-events body into a plain text
 * stream of the assistant's reply. Only `delta.content` is forwarded, so
 * reasoning tokens and metadata never reach the client.
 */
export function sseToTextStream(
  body: ReadableStream<Uint8Array>,
): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";

  const textFromLine = (line: string): string => {
    if (!line.startsWith("data:")) return "";
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") return "";
    try {
      const json = JSON.parse(payload);
      const content = json?.choices?.[0]?.delta?.content;
      return typeof content === "string" ? content : "";
    } catch {
      return "";
    }
  };

  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        const text = lines.map(textFromLine).join("");
        if (text) controller.enqueue(encoder.encode(text));
      },
      flush(controller) {
        const text = textFromLine(buffer + decoder.decode());
        if (text) controller.enqueue(encoder.encode(text));
      },
    }),
  );
}
