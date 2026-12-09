import { describe, it, expect } from "vitest";
import { sseToTextStream } from "@/lib/groq-stream";

const toStream = (chunks: string[]) => {
  const enc = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(c) {
      chunks.forEach((x) => c.enqueue(enc.encode(x)));
      c.close();
    },
  });
};
const read = async (s: ReadableStream<Uint8Array>) => new Response(s).text();
const line = (delta: object) =>
  `data: ${JSON.stringify({ choices: [{ delta }] })}\n\n`;

describe("sseToTextStream", () => {
  it("emits only delta.content and ignores reasoning and [DONE]", async () => {
    const out = await read(
      sseToTextStream(
        toStream([
          line({ role: "assistant" }),
          line({ reasoning: "thinking..." }),
          line({ content: "Hel" }),
          line({ content: "lo" }),
          "data: [DONE]\n\n",
        ]),
      ),
    );
    expect(out).toBe("Hello");
  });

  it("handles events split across chunks and multi-byte characters", async () => {
    const full = line({ content: "héllo ✓" });
    const bytes = new TextEncoder().encode(full);
    // Split mid-event and mid-character.
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(bytes.slice(0, 30));
        c.enqueue(bytes.slice(30, 41));
        c.enqueue(bytes.slice(41));
        c.close();
      },
    });
    expect(await read(sseToTextStream(stream))).toBe("héllo ✓");
  });

  it("skips malformed events and flushes a final unterminated one", async () => {
    const out = await read(
      sseToTextStream(
        toStream(["data: {oops\n", line({ content: "a" }).trimEnd()]),
      ),
    );
    expect(out).toBe("a");
  });
});
