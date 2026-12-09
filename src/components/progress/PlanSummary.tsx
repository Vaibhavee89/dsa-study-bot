"use client";

import Link from "next/link";
import { Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useStudyPlan } from "@/hooks/useStudyPlan";

/** Compact plan status for the sidebar. */
export function PlanSummary() {
  const { plan, evaluation, create } = useStudyPlan();
  const nextOpen = evaluation?.items.find((e) => !e.done)?.item;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-[18px] w-[18px] text-primary" />
          My Study Plan
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!plan ? (
          <>
            <p className="text-[14px] leading-[22px] text-muted-foreground">
              A checklist of your next problems and goals that ticks itself off
              as you progress.
            </p>
            <Button size="sm" className="w-full" onClick={create}>
              Create my plan
            </Button>
          </>
        ) : (
          <>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-label">
                <span className="text-muted-foreground">Progress</span>
                <span
                  className="text-mono-sm tabular"
                  data-testid="plan-summary-progress"
                >
                  {evaluation?.doneCount ?? 0} of {evaluation?.total ?? 0} done
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${evaluation?.percent ?? 0}%` }}
                />
              </div>
            </div>
            {nextOpen && (
              <p className="text-label-sm text-muted-foreground">
                Up next:{" "}
                <span className="font-medium text-foreground">
                  {nextOpen.kind === "problem"
                    ? nextOpen.title
                    : nextOpen.label}
                </span>
              </p>
            )}
            <Link
              href="/dashboard#study-plan"
              className="text-label font-medium text-primary hover:underline"
            >
              Open full plan
            </Link>
          </>
        )}
      </CardContent>
    </Card>
  );
}
