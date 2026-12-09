"use client";

import { useMemo } from "react";
import { Calendar, ExternalLink, CheckCircle2, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getDailyProblem } from "@/data";
import { useProblemProgress } from "@/hooks/useProgress";
import { DIFFICULTY_BADGE } from "@/lib/difficulty-style";
import { cn } from "@/lib/utils";

export function DailyChallenge({
  onSelectProblem,
}: {
  onSelectProblem?: (problem: string) => void;
}) {
  const dailyProblem = useMemo(() => getDailyProblem(), []);
  const { isCompleted, isInProgress } = useProblemProgress(dailyProblem.id);

  const handleAskAbout = () => {
    if (onSelectProblem) {
      onSelectProblem(
        `I'd like help with today's daily challenge: ${dailyProblem.title} (LeetCode #${dailyProblem.leetcodeId}). Can you give me a hint on how to approach this problem?`,
      );
    }
  };

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          Daily Challenge
          {isCompleted && (
            <CheckCircle2 className="ml-auto h-4 w-4 text-success" />
          )}
          {isInProgress && !isCompleted && (
            <Clock className="ml-auto h-4 w-4 text-warning" />
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-[15px] font-semibold">{dailyProblem.title}</h3>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-label-sm font-semibold capitalize",
                DIFFICULTY_BADGE[dailyProblem.difficulty],
              )}
            >
              {dailyProblem.difficulty}
            </span>
          </div>
          <p className="line-clamp-2 text-[14px] leading-[22px] text-muted-foreground">
            {dailyProblem.description}
          </p>
        </div>

        <div className="flex flex-wrap gap-1">
          {dailyProblem.topics.slice(0, 3).map((topic) => (
            <span
              key={topic}
              className="rounded-md bg-surface-container-high px-2 py-0.5 text-label-sm text-muted-foreground"
            >
              {topic}
            </span>
          ))}
        </div>

        <div className="flex gap-2">
          <Button
            variant="default"
            size="sm"
            className="flex-1"
            onClick={handleAskAbout}
          >
            Ask for Hints
          </Button>
          {dailyProblem.leetcodeUrl && (
            <Button variant="outline" size="sm" asChild>
              <a
                href={dailyProblem.leetcodeUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
