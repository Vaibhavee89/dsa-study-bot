"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Flame, Target, Trophy, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HEAT, HeatLegend } from "@/components/progress/heat";
import { PracticeCard } from "@/components/progress/PracticeCard";
import { StudyPlanCard } from "@/components/progress/StudyPlanCard";
import {
  DIFFICULTY_BADGE,
  DIFFICULTY_FILL,
  DIFFICULTY_TEXT,
} from "@/lib/difficulty-style";
import { cn } from "@/lib/utils";
import { useProgress } from "@/hooks/useProgress";
import { problems, topics } from "@/data";
import { ThemeToggle } from "@/components/theme-toggle";
import { LeetCodeLink } from "@/components/leetcode";

export default function DashboardPage() {
  const { progress, isLoading, getTopicProgressStats, getStreakCalendar } =
    useProgress();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">
          Loading dashboard...
        </div>
      </div>
    );
  }

  const topicStats = getTopicProgressStats();
  const calendar = getStreakCalendar(30);
  const totalProblems = problems.length;
  const completionRate = progress?.totalProblemsAttempted
    ? Math.round(
        (progress.totalProblemsCompleted / progress.totalProblemsAttempted) *
          100,
      )
    : 0;

  // Calculate difficulty breakdown
  const difficultyBreakdown = {
    easy: {
      total: problems.filter((p) => p.difficulty === "easy").length,
      completed: 0,
    },
    medium: {
      total: problems.filter((p) => p.difficulty === "medium").length,
      completed: 0,
    },
    hard: {
      total: problems.filter((p) => p.difficulty === "hard").length,
      completed: 0,
    },
  };

  if (progress?.problems) {
    Object.values(progress.problems).forEach((p) => {
      if (p.status === "completed") {
        const problem = problems.find((prob) => prob.id === p.problemId);
        if (problem) {
          difficultyBreakdown[problem.difficulty].completed++;
        }
      }
    });
  }

  // Get recent activity
  const recentActivity = progress?.problems
    ? Object.values(progress.problems)
        .filter((p) => p.lastAttempted)
        .sort(
          (a, b) =>
            new Date(b.lastAttempted).getTime() -
            new Date(a.lastAttempted).getTime(),
        )
        .slice(0, 5)
    : [];

  const overallPercent =
    totalProblems > 0
      ? Math.round(
          ((progress?.totalProblemsCompleted || 0) / totalProblems) * 100,
        )
      : 0;

  const stats = [
    {
      icon: Flame,
      value: progress?.dayStreak || 0,
      label: "Day Streak",
      tone: "bg-warning/15 text-warning",
    },
    {
      icon: Target,
      value: progress?.totalProblemsAttempted || 0,
      label: "Attempted",
      tone: "bg-primary/10 text-primary",
    },
    {
      icon: Trophy,
      value: progress?.totalProblemsCompleted || 0,
      label: "Completed",
      tone: "bg-success/15 text-success",
    },
    {
      icon: TrendingUp,
      value: `${completionRate}%`,
      label: "Success Rate",
      tone: "bg-surface-container-highest text-muted-foreground",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-outline-variant bg-background">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Back to chat"
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-container-high hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="text-title font-semibold">Analytics Dashboard</h1>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] space-y-6 px-6 py-6">
        <section
          aria-label="Key metrics"
          className="grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          {stats.map(({ icon: Icon, value, label, tone }) => (
            <Card key={label}>
              <CardContent className="flex items-center gap-4">
                <span
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg",
                    tone,
                  )}
                >
                  <Icon className="h-[22px] w-[22px]" />
                </span>
                <div>
                  <p className="text-headline font-bold tabular leading-tight">
                    {value}
                  </p>
                  <p className="text-label text-muted-foreground">{label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        <StudyPlanCard />

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="py-6">
            <CardHeader className="px-6">
              <div className="flex items-center justify-between">
                <CardTitle>30-Day Activity</CardTitle>
                <HeatLegend />
              </div>
            </CardHeader>
            <CardContent className="px-6">
              <div
                role="grid"
                aria-label="30-day activity heatmap"
                className="grid grid-cols-10 gap-2"
              >
                {calendar.map((day) => (
                  <div
                    key={day.date}
                    className={cn(
                      "aspect-square rounded transition-colors",
                      HEAT[Math.min(Math.max(day.count, 0), 3)],
                    )}
                    title={`${day.date}: ${day.count} completed`}
                  />
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="py-6">
            <CardHeader className="px-6">
              <CardTitle>Difficulty Progress</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 px-6">
              {(["easy", "medium", "hard"] as const).map((diff) => {
                const data = difficultyBreakdown[diff];
                const percentage =
                  data.total > 0
                    ? Math.round((data.completed / data.total) * 100)
                    : 0;
                return (
                  <div key={diff}>
                    <div className="mb-1.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-label font-medium capitalize">
                          {diff}
                        </span>
                        <span className="text-mono-sm text-muted-foreground tabular">
                          {data.completed}/{data.total}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "text-mono-sm tabular",
                          DIFFICULTY_TEXT[diff],
                        )}
                      >
                        {percentage}%
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-surface-container-high">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          DIFFICULTY_FILL[diff],
                        )}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="py-6">
            <CardHeader className="px-6">
              <CardTitle>Topic Progress</CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              {topicStats.length === 0 ? (
                <p className="text-[14px] leading-[22px] text-muted-foreground">
                  Start solving problems to see topic progress!
                </p>
              ) : (
                <div className="max-h-64 space-y-4 overflow-y-auto">
                  {topicStats.map((stat) => {
                    const topic = topics.find((t) => t.slug === stat.topic);
                    return (
                      <div key={stat.topic}>
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="flex items-center gap-2 text-label font-medium">
                            <span>{topic?.icon || "📚"}</span>
                            {topic?.name || stat.topic}
                          </span>
                          <span className="text-mono-sm text-muted-foreground tabular">
                            {stat.completed}/{stat.attempted}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${stat.percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="py-6">
            <CardHeader className="px-6">
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              {recentActivity.length === 0 ? (
                <p className="text-[14px] leading-[22px] text-muted-foreground">
                  No recent activity yet. Start practicing!
                </p>
              ) : (
                <ul className="divide-y divide-outline-variant">
                  {recentActivity.map((activity) => {
                    const problem = problems.find(
                      (p) => p.id === activity.problemId,
                    );
                    return (
                      <li
                        key={activity.problemId}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-label font-medium">
                            {problem?.title || activity.problemId}
                          </p>
                          <p className="text-mono-sm text-muted-foreground">
                            {activity.lastAttempted}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-label-sm font-semibold capitalize",
                            activity.status === "completed"
                              ? DIFFICULTY_BADGE.easy
                              : DIFFICULTY_BADGE.medium,
                          )}
                        >
                          {activity.status}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>

        <PracticeCard />

        <section className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <LeetCodeLink />
          </div>
          <Card className="py-6 lg:col-span-2">
            <CardHeader className="px-6">
              <CardTitle>Overall Progress</CardTitle>
            </CardHeader>
            <CardContent className="px-6">
              <div className="flex items-center gap-6">
                <div className="flex-1">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-label font-medium">
                      Problems Completed
                    </span>
                    <span className="text-mono-sm text-muted-foreground tabular">
                      {progress?.totalProblemsCompleted || 0} / {totalProblems}
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-surface-container-high">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${overallPercent}%` }}
                    />
                  </div>
                </div>
                <div className="text-display-mobile font-bold tabular text-primary">
                  {overallPercent}%
                </div>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}
