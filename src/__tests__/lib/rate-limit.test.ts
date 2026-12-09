import { describe, it, expect } from "vitest";
import { createRateLimiter, getClientKey } from "@/lib/rate-limit";

describe("createRateLimiter", () => {
  it("allows up to the limit then blocks with a retry time", () => {
    const check = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(check("a", 0).ok).toBe(true);
    expect(check("a", 100).ok).toBe(true);
    const blocked = check("a", 200);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBe(1);
  });

  it("frees capacity as the window slides", () => {
    const check = createRateLimiter({ limit: 1, windowMs: 1000 });
    expect(check("a", 0).ok).toBe(true);
    expect(check("a", 999).ok).toBe(false);
    expect(check("a", 1000).ok).toBe(true);
  });

  it("tracks clients separately and bounds memory", () => {
    const check = createRateLimiter({ limit: 1, windowMs: 1000, maxKeys: 2 });
    expect(check("a", 0).ok).toBe(true);
    expect(check("b", 0).ok).toBe(true);
    expect(check("c", 0).ok).toBe(true); // evicts "a"
    expect(check("a", 1).ok).toBe(true); // forgotten, allowed again
    expect(check("c", 1).ok).toBe(false);
  });
});

describe("getClientKey", () => {
  it("uses the first forwarded address, then x-real-ip, then a fallback", () => {
    expect(
      getClientKey(new Headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2" })),
    ).toBe("1.1.1.1");
    expect(getClientKey(new Headers({ "x-real-ip": "3.3.3.3" }))).toBe(
      "3.3.3.3",
    );
    expect(getClientKey(new Headers())).toBe("unknown");
  });
});
