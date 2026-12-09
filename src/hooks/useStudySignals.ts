"use client";

import { useSyncExternalStore } from "react";
import {
  EMPTY_SIGNALS,
  getStudySignals,
  subscribeStudySignals,
  type StudySignals,
} from "@/lib/study-signals";

export function useStudySignals(): StudySignals {
  return useSyncExternalStore(
    subscribeStudySignals,
    getStudySignals,
    () => EMPTY_SIGNALS,
  );
}
