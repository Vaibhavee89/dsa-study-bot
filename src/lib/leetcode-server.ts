/** Thrown when LeetCode can't be reached or returns a non-OK response. */
export class LeetCodeUpstreamError extends Error {}

/**
 * Runs a query against LeetCode's public GraphQL endpoint.
 * Only public data is requested; no credentials are involved.
 */
export async function leetcodeGraphql<T>(
  query: string,
  variables: Record<string, unknown>,
): Promise<T | undefined> {
  let response: Response;
  try {
    response = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Referer: "https://leetcode.com",
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
  } catch {
    throw new LeetCodeUpstreamError("Could not reach LeetCode");
  }
  if (!response.ok) {
    throw new LeetCodeUpstreamError(`LeetCode responded ${response.status}`);
  }
  const json = await response.json();
  return json?.data as T | undefined;
}
