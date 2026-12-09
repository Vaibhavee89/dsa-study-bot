"use client";

import { Flame, Trophy, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useProgress } from "@/hooks/useProgress";

export function StreakCard() {
  const { progress, isLoading } = useProgress();

  if (isLoading || !progress) {
    return (
      <Card>
        <CardContent>
          <div className="h-20 animate-pulse rounded-lg bg-surface-container-high" />
        </CardContent>
      </Card>
    );
  }

  const stats = [
    {
      icon: Flame,
      value: progress.dayStreak,
      label: "Day Streak",
      tone: "bg-warning/15 text-warning",
    },
    {
      icon: Target,
      value: progress.totalProblemsAttempted,
      label: "Attempted",
      tone: "bg-primary/10 text-primary",
    },
    {
      icon: Trophy,
      value: progress.totalProblemsCompleted,
      label: "Completed",
      tone: "bg-success/15 text-success",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your Progress</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-3">
          {stats.map(({ icon: Icon, value, label, tone }) => (
            <div key={label} className="flex flex-col items-center gap-1">
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone}`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <div className="text-headline font-bold tabular leading-tight">
                {value}
              </div>
              <div className="text-label-sm text-muted-foreground">{label}</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
