export interface RateLimitResult {
  ok: boolean;
  /** Seconds until the caller may retry (0 when allowed). */
  retryAfter: number;
}

/**
 * Sliding-window rate limiter held in memory. On serverless platforms each
 * instance keeps its own counters, so this is a best-effort guard against
 * runaway clients, not a hard global quota. Pair it with a platform-level
 * rule (e.g. Vercel Firewall rate limiting) for a strict limit.
 */
export function createRateLimiter({
  limit,
  windowMs,
  maxKeys = 5000,
}: {
  limit: number;
  windowMs: number;
  maxKeys?: number;
}) {
  const hits = new Map<string, number[]>();

  return function check(key: string, now = Date.now()): RateLimitResult {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);

    if (recent.length >= limit) {
      hits.set(key, recent);
      return {
        ok: false,
        retryAfter: Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000)),
      };
    }

    recent.push(now);
    // Re-insert so the least recently used keys come first when evicting.
    hits.delete(key);
    hits.set(key, recent);

    // Drop the least recently used keys when the table grows too large.
    while (hits.size > maxKeys) {
      const oldest = hits.keys().next().value;
      if (oldest === undefined) break;
      hits.delete(oldest);
    }
    return { ok: true, retryAfter: 0 };
  };
}

/** Best-effort client identifier from proxy headers. */
export function getClientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}
