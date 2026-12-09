import { NextRequest, NextResponse } from "next/server";
import { parseLeetCodeUsername, type LeetCodeSubmission } from "@/lib/leetcode";
import { leetcodeGraphql } from "@/lib/leetcode-server";

const QUERY = `
  query recentAc($username: String!, $limit: Int!) {
    matchedUser(username: $username) { username }
    recentAcSubmissionList(username: $username, limit: $limit) {
      title
      titleSlug
      timestamp
    }
  }
`;

interface RecentAc {
  title: string;
  titleSlug: string;
  timestamp: string;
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
    const data = await leetcodeGraphql<{
      matchedUser: { username: string } | null;
      recentAcSubmissionList: RecentAc[] | null;
    }>(QUERY, { username, limit: 20 });

    if (!data?.matchedUser) {
      return NextResponse.json(
        { error: `No LeetCode user named "${username}" was found` },
        { status: 404 },
      );
    }

    const submissions: LeetCodeSubmission[] = (
      data.recentAcSubmissionList ?? []
    ).map((s) => ({
      title: s.title,
      titleSlug: s.titleSlug,
      // LeetCode returns a unix timestamp in seconds, as a string.
      solvedAt: new Date(Number(s.timestamp) * 1000).toISOString(),
    }));
    return NextResponse.json({ submissions });
  } catch {
    return NextResponse.json(
      { error: "LeetCode is not responding right now. Try again later." },
      { status: 502 },
    );
  }
}
