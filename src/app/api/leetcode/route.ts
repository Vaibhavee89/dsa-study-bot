import { NextRequest, NextResponse } from "next/server";
import { parseLeetCodeUsername, type LeetCodeStats } from "@/lib/leetcode";
import { leetcodeGraphql } from "@/lib/leetcode-server";

const QUERY = `
  query userStats($username: String!) {
    matchedUser(username: $username) {
      username
      profile { realName userAvatar ranking }
      submitStatsGlobal { acSubmissionNum { difficulty count } }
      userCalendar { streak totalActiveDays }
      tagProblemCounts {
        fundamental { tagName tagSlug problemsSolved }
        intermediate { tagName tagSlug problemsSolved }
        advanced { tagName tagSlug problemsSolved }
      }
      languageProblemCount { languageName problemsSolved }
    }
    userContestRanking(username: $username) {
      rating
      attendedContestsCount
      topPercentage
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
  tagProblemCounts?: Record<
    string,
    { tagName: string; tagSlug: string; problemsSolved: number }[] | null
  > | null;
  languageProblemCount?:
    | { languageName: string; problemsSolved: number }[]
    | null;
}

interface ContestRanking {
  rating: number;
  attendedContestsCount: number;
  topPercentage: number | null;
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
      matchedUser: MatchedUser | null;
      userContestRanking?: ContestRanking | null;
    }>(QUERY, { username });
    const user = data?.matchedUser;
    const contest = data?.userContestRanking;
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
      topics: Object.values(user.tagProblemCounts ?? {})
        .flatMap((tier) => tier ?? [])
        .filter((t) => t.problemsSolved > 0)
        .map((t) => ({
          tagSlug: t.tagSlug,
          tagName: t.tagName,
          solved: t.problemsSolved,
        }))
        .sort((a, b) => b.solved - a.solved),
      contest:
        contest && contest.attendedContestsCount > 0
          ? {
              rating: Math.round(contest.rating),
              attended: contest.attendedContestsCount,
              topPercentage: contest.topPercentage ?? null,
            }
          : null,
      languages: (user.languageProblemCount ?? [])
        .map((l) => ({ name: l.languageName, solved: l.problemsSolved }))
        .sort((a, b) => b.solved - a.solved),
      fetchedAt: new Date().toISOString(),
    };
    return NextResponse.json(stats);
  } catch {
    return NextResponse.json(
      { error: "LeetCode is not responding right now. Try again later." },
      { status: 502 },
    );
  }
}
