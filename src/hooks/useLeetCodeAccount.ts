"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  fetchLeetCodeStats,
  fetchLeetCodeSubmissions,
  getLinkedUsername,
  getShareWithCoach,
  linkLeetCodeAccount,
  parseLeetCodeUsername,
  setCachedStats,
  setCachedSubmissions,
  setShareWithCoach,
  subscribeToLeetCodeLink,
  unlinkLeetCodeAccount,
  type LeetCodeStats,
} from "@/lib/leetcode";
import { syncSolvedProblems, type SyncResult } from "@/lib/leetcode-sync";

const messageOf = (e: unknown, fallback = "Something went wrong") =>
  e instanceof Error ? e.message : fallback;

/**
 * Everything about the linked LeetCode account: link/unlink, stats, syncing
 * recent solves into local progress, and the "share with chat" setting.
 * Stats and syncing run on mount and whenever `refresh` is called.
 */
export function useLeetCodeAccount() {
  const username = useSyncExternalStore(
    subscribeToLeetCodeLink,
    getLinkedUsername,
    () => null,
  );
  const shareWithCoach = useSyncExternalStore(
    subscribeToLeetCodeLink,
    getShareWithCoach,
    () => true,
  );

  const [stats, setStats] = useState<LeetCodeStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sync, setSync] = useState<SyncResult | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    fetchLeetCodeStats(username)
      .then((result) => {
        if (cancelled) return;
        setStats(result);
        setCachedStats(result);
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(messageOf(e));
      })
      .finally(() => {
        if (!cancelled) setRefreshing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [username, refreshKey]);

  // Mark problems completed in the app from recent accepted submissions.
  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    fetchLeetCodeSubmissions(username)
      .then((submissions) => {
        if (cancelled) return;
        setCachedSubmissions(submissions);
        setSync(syncSolvedProblems(submissions));
        setSyncError(null);
      })
      .catch((e) => {
        if (!cancelled) setSyncError(messageOf(e, "Sync failed"));
      });
    return () => {
      cancelled = true;
    };
  }, [username, refreshKey]);

  /** Verifies the account exists, then links it. Returns true on success. */
  const link = useCallback(async (input: string): Promise<boolean> => {
    const parsed = parseLeetCodeUsername(input);
    if (!parsed) {
      setError("Enter a valid LeetCode username or profile URL");
      return false;
    }
    setSubmitting(true);
    setError(null);
    try {
      const result = await fetchLeetCodeStats(parsed);
      setStats(result);
      setCachedStats(result);
      linkLeetCodeAccount(result.username);
      return true;
    } catch (e) {
      setError(messageOf(e));
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const refresh = useCallback(() => {
    setRefreshing(true);
    setRefreshKey((k) => k + 1);
  }, []);

  const unlink = useCallback(() => {
    unlinkLeetCodeAccount();
    setStats(null);
    setSync(null);
    setSyncError(null);
    setError(null);
  }, []);

  return {
    username,
    stats,
    /** Stats belong to the currently linked username. */
    statsReady:
      !!stats &&
      !!username &&
      stats.username.toLowerCase() === username.toLowerCase(),
    error,
    sync,
    syncError,
    loading: submitting || refreshing,
    shareWithCoach,
    setShareWithCoach,
    link,
    refresh,
    unlink,
  };
}

export function describeSync(sync: SyncResult): string {
  if (sync.newlyCompleted.length > 0) {
    const n = sync.newlyCompleted.length;
    return `Marked ${n} problem${n === 1 ? "" : "s"} completed: ${sync.newlyCompleted
      .map((p) => p.title)
      .join(", ")}.`;
  }
  if (sync.matched > 0)
    return "Progress is up to date with your LeetCode solves.";
  if (sync.checked === 0) {
    return "No recent accepted submissions on LeetCode to sync.";
  }
  return `None of your ${sync.checked} most recent accepted submissions match a problem here.`;
}
