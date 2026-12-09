import { describe, it, expect, vi, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/leetcode/route";

const req = (qs: string) =>
  new NextRequest(`http://localhost/api/leetcode${qs}`);

afterEach(() => vi.unstubAllGlobals());

describe("GET /api/leetcode", () => {
  it("rejects invalid usernames without calling LeetCode", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await GET(req("?username=a/b"));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 404 when the user does not exist", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ data: { matchedUser: null } }),
      }),
    );
    const res = await GET(req("?username=ghost"));
    expect(res.status).toBe(404);
  });

  it("maps LeetCode's response to our stats shape", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          data: {
            matchedUser: {
              username: "someone",
              profile: {
                realName: "Some One",
                userAvatar: "x.png",
                ranking: 42,
              },
              submitStatsGlobal: {
                acSubmissionNum: [
                  { difficulty: "All", count: 10 },
                  { difficulty: "Easy", count: 5 },
                  { difficulty: "Medium", count: 4 },
                  { difficulty: "Hard", count: 1 },
                ],
              },
              userCalendar: { streak: 3, totalActiveDays: 20 },
            },
          },
        }),
      }),
    );
    const res = await GET(req("?username=someone"));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body).toMatchObject({
      username: "someone",
      ranking: 42,
      solved: { all: 10, easy: 5, medium: 4, hard: 1 },
      streak: 3,
      totalActiveDays: 20,
    });
  });

  it("returns 502 when LeetCode is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    const res = await GET(req("?username=someone"));
    expect(res.status).toBe(502);
  });
});

describe("GET /api/leetcode/submissions", () => {
  it("maps recent accepted submissions", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          data: {
            matchedUser: { username: "someone" },
            recentAcSubmissionList: [
              {
                title: "Two Sum",
                titleSlug: "two-sum",
                timestamp: "1772359200",
              },
            ],
          },
        }),
      }),
    );
    const { GET: getSubmissions } = await import(
      "@/app/api/leetcode/submissions/route"
    );
    const res = await getSubmissions(
      new NextRequest(
        "http://localhost/api/leetcode/submissions?username=someone",
      ),
    );
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.submissions).toEqual([
      {
        title: "Two Sum",
        titleSlug: "two-sum",
        solvedAt: new Date(1772359200 * 1000).toISOString(),
      },
    ]);
  });

  it("rejects invalid usernames", async () => {
    const { GET: getSubmissions } = await import(
      "@/app/api/leetcode/submissions/route"
    );
    const res = await getSubmissions(
      new NextRequest("http://localhost/api/leetcode/submissions?username=a/b"),
    );
    expect(res.status).toBe(400);
  });
});
