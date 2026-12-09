import { describe, it, expect, vi, afterEach } from "vitest";
import { streamChat } from "@/lib/chat-client";

afterEach(() => vi.unstubAllGlobals());

const payload = { messages: [{ role: "user" as const, content: "hi" }] };

function streamOf(chunks: string[]) {
  const enc = new TextEncoder();
  return new Response(
    new ReadableStream({
      start(c) {
        chunks.forEach((x) => c.enqueue(enc.encode(x)));
        c.close();
      },
    }),
  );
}

describe("streamChat", () => {
  it("reports the growing text after each chunk and returns the full reply", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(streamOf(["Hel", "lo"])));
    const seen: string[] = [];
    const full = await streamChat(payload, (t) => seen.push(t));
    expect(full).toBe("Hello");
    expect(seen[0]).toBe("Hel");
    expect(seen.at(-1)).toBe("Hello");
  });

  it("throws the server's error message on HTTP errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "Too many requests." }), {
          status: 429,
        }),
      ),
    );
    await expect(streamChat(payload, () => {})).rejects.toThrow(
      "Too many requests.",
    );
  });

  it("rejects an empty reply", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(streamOf([])));
    await expect(streamChat(payload, () => {})).rejects.toThrow(
      "No response content",
    );
  });
});
