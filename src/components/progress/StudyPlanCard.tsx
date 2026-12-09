"use client";

import { useState } from "react";
import { CheckCircle2, Circle, ExternalLink, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useStudyPlan } from "@/hooks/useStudyPlan";
import { DIFFICULTY_BADGE } from "@/lib/difficulty-style";
import type { EvaluatedItem } from "@/lib/study-plan";
import { cn } from "@/lib/utils";

function PlanRow({ entry }: { entry: EvaluatedItem }) {
  const { item, done } = entry;
  const Icon = done ? CheckCircle2 : Circle;
  return (
    <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <Icon
        aria-hidden="true"
        className={cn(
          "mt-0.5 h-5 w-5 shrink-0",
          done ? "text-success" : "text-outline",
        )}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {item.kind === "problem" ? (
            <>
              {item.url ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "inline-flex items-center gap-1 text-label font-medium hover:underline",
                    done && "text-muted-foreground line-through",
                  )}
                >
                  {item.title}
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              ) : (
                <span className="text-label font-medium">{item.title}</span>
              )}
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-label-sm font-semibold capitalize",
                  DIFFICULTY_BADGE[item.difficulty],
                )}
              >
                {item.difficulty}
              </span>
            </>
          ) : (
            <>
              <span
                className={cn(
                  "text-label font-medium",
                  done && "text-muted-foreground line-through",
                )}
              >
                {item.label}
              </span>
              {!done && entry.total !== undefined && (
                <span className="text-mono-sm text-muted-foreground tabular">
                  {entry.amount}/{entry.total}
                </span>
              )}
            </>
          )}
        </div>
        <p className="text-label-sm text-muted-foreground">
          {item.kind === "problem" ? item.reason : item.detail}
        </p>
      </div>
      <span className="sr-only">{done ? "Done" : "To do"}</span>
    </li>
  );
}

/** The saved study plan as a checklist that ticks itself off from progress. */
export function StudyPlanCard() {
  const { plan, evaluation, create, clear } = useStudyPlan();
  const [confirming, setConfirming] = useState(false);

  const inProgress =
    evaluation !== null &&
    evaluation.doneCount > 0 &&
    evaluation.doneCount < evaluation.total;

  return (
    <Card id="study-plan" className="scroll-mt-20 py-6">
      <CardHeader className="px-6">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <Target className="h-[18px] w-[18px] text-primary" />
            My Study Plan
          </CardTitle>
          {plan && (
            <div className="flex items-center gap-2">
              {confirming ? (
                <>
                  <span className="text-label-sm text-muted-foreground">
                    Replace this plan?
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirming(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      create();
                      setConfirming(false);
                    }}
                  >
                    Yes, rebuild
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      inProgress ? setConfirming(true) : create()
                    }
                  >
                    Rebuild plan
                  </Button>
                  <Button size="sm" variant="ghost" onClick={clear}>
                    Delete
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 px-6">
        {!plan ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-[14px] leading-[22px] text-muted-foreground">
              Turn your level, gaps and quiz results into a checklist. Problems
              and goals tick themselves off as you solve and practise, including
              problems synced from LeetCode.
            </p>
            <Button onClick={create}>Create my plan</Button>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-label">
                <span className="text-muted-foreground">
                  {plan.level}
                  {plan.focus ? ` · focus: ${plan.focus}` : ""}
                </span>
                <span
                  className="text-mono-sm tabular"
                  data-testid="plan-progress"
                >
                  {evaluation
                    ? `${evaluation.doneCount} of ${evaluation.total} done`
                    : ""}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Study plan progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={evaluation?.percent ?? 0}
                className="h-2.5 overflow-hidden rounded-full bg-surface-container-high"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${evaluation?.percent ?? 0}%` }}
                />
              </div>
            </div>
            {evaluation && evaluation.doneCount === evaluation.total && (
              <p className="rounded-lg bg-success/10 px-3 py-2 text-label text-success">
                Plan complete! Rebuild it for your next set of problems.
              </p>
            )}
            <ul className="divide-y divide-outline-variant">
              {evaluation?.items.map((entry) => (
                <PlanRow key={entry.item.id} entry={entry} />
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
