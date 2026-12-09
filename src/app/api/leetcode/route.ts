import { NextRequest, NextResponse } from "next/server";
import { parseLeetCodeUsername, type LeetCodeStats } from "@/lib/leetcode";

const QUERY = `
  query userStats($username: String!) {
    matchedUser(username: $username) {
      username
      profile { realName userAvatar ranking }
      submitStatsGlobal { acSubmissionNum { difficulty count } }
      userCalendar { streak totalActiveDays }
    }
  }
`;

interface MatchedUser {
  username: string;
  profile: {
    realName: string | null;
    userAvatar: string | null;
    ranking: number | null;
  };
  submitStatsGlobal: {
    acSubmissionNum: { difficulty: string; count: number }[];
  };
  userCalendar: { streak: number; totalActiveDays: number } | null;
}

export async function GET(request: NextRequest) {
  const username = parseLeetCodeUsername(
    request.nextUrl.searchParams.get("username") ?? "",
  );
  if (!username) {
    return NextResponse.json(
      { error: "Enter a valid LeetCode username" },
      { status: 400 },
    );
  }

  try {
    // Only public profile data is requested; no credentials are involved.
    const response = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Referer: "https://leetcode.com",
      },
      body: JSON.stringify({ query: QUERY, variables: { username } }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "LeetCode is not responding right now. Try again later." },
        { status: 502 },
      );
    }

    const json = await response.json();
    const user: MatchedUser | null | undefined = json?.data?.matchedUser;
    if (!user) {
      return NextResponse.json(
        { error: `No LeetCode user named "${username}" was found` },
        { status: 404 },
      );
    }

    const count = (difficulty: string) =>
      user.submitStatsGlobal.acSubmissionNum.find(
        (s) => s.difficulty === difficulty,
      )?.count ?? 0;

    const stats: LeetCodeStats = {
      username: user.username,
      realName: user.profile.realName || null,
      avatar: user.profile.userAvatar || null,
      ranking: user.profile.ranking || null,
      solved: {
        all: count("All"),
        easy: count("Easy"),
        medium: count("Medium"),
        hard: count("Hard"),
      },
      streak: user.userCalendar?.streak ?? 0,
      totalActiveDays: user.userCalendar?.totalActiveDays ?? 0,
      fetchedAt: new Date().toISOString(),
    };
    return NextResponse.json(stats);
  } catch {
    return NextResponse.json(
      { error: "Could not reach LeetCode. Try again later." },
      { status: 502 },
    );
  }
}
