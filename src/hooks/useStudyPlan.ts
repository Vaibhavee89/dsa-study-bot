"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { getLearnerInput } from "@/lib/coach-context";
import { computeCoverage } from "@/lib/learner-profile";
import { EMPTY_SIGNALS, type StudySignals } from "@/lib/study-signals";
import {
  buildStudyPlan,
  clearStudyPlan,
  evaluatePlan,
  getStudyPlan,
  saveStudyPlan,
  subscribeStudyPlan,
  type PlanEvaluation,
  type StudyPlan,
} from "@/lib/study-plan";
import { useProgress } from "@/hooks/useProgress";
import { useStudySignals } from "@/hooks/useStudySignals";

export function useStudyPlan(): {
  plan: StudyPlan | null;
  evaluation: PlanEvaluation | null;
  create: () => void;
  clear: () => void;
} {
  const plan = useSyncExternalStore(
    subscribeStudyPlan,
    getStudyPlan,
    () => null,
  );
  const { progress } = useProgress();
  const signals: StudySignals = useStudySignals() ?? EMPTY_SIGNALS;

  const evaluation = useMemo(() => {
    if (!plan || !progress) return null;
    const { stats } = getLearnerInput();
    return evaluatePlan(plan, {
      progress,
      coverage: computeCoverage(stats, progress),
      signals,
    });
  }, [plan, progress, signals]);

  const create = useCallback(() => {
    saveStudyPlan(buildStudyPlan(getLearnerInput()));
  }, []);

  return { plan, evaluation, create, clear: clearStudyPlan };
}
