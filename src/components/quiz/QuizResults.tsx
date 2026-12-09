"use client";

import { Trophy, Target, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface QuizResultsProps {
  correct: number;
  total: number;
  percentage: number;
  onRetry: () => void;
  onClose: () => void;
}

export function QuizResults({
  correct,
  total,
  percentage,
  onRetry,
  onClose,
}: QuizResultsProps) {
  const getMessage = () => {
    if (percentage >= 90) return "Excellent!";
    if (percentage >= 70) return "Great job!";
    if (percentage >= 50) return "Good effort!";
    return "Keep practicing!";
  };

  const ringColor =
    percentage >= 70
      ? "text-success"
      : percentage >= 50
        ? "text-warning"
        : "text-destructive";

  return (
    <div className="space-y-6 text-center">
      <h3 className="text-headline font-bold">{getMessage()}</h3>

      <div className="flex justify-center">
        <div className="relative h-32 w-32">
          <svg
            className="h-full w-full -rotate-90"
            viewBox="0 0 128 128"
            aria-hidden="true"
          >
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              className="text-surface-container-high"
            />
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="currentColor"
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${percentage * 3.52} 352`}
              className={ringColor}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-3xl font-bold tabular">{percentage}%</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-outline-variant bg-surface-container-low p-4">
          <Target className="mx-auto mb-1 h-5 w-5 text-primary" />
          <div className="text-2xl font-bold tabular">{correct}</div>
          <div className="text-label-sm text-muted-foreground">Correct</div>
        </div>
        <div className="rounded-lg border border-outline-variant bg-surface-container-low p-4">
          <Trophy className="mx-auto mb-1 h-5 w-5 text-warning" />
          <div className="text-2xl font-bold tabular">{total}</div>
          <div className="text-label-sm text-muted-foreground">Total</div>
        </div>
      </div>

      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={onRetry}>
          <RotateCcw className="mr-2 h-4 w-4" />
          Try Again
        </Button>
        <Button className={cn("flex-1")} onClick={onClose}>
          Done
        </Button>
      </div>
    </div>
  );
}
