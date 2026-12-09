"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ExternalLink, Link2, RefreshCw, Unlink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { syncSolvedProblems, type SyncResult } from "@/lib/leetcode-sync";
import { Input } from "@/components/ui/input";
import {
  fetchLeetCodeStats,
  fetchLeetCodeSubmissions,
  getShareWithCoach,
  setCachedStats,
  setCachedSubmissions,
  setShareWithCoach,
  getLinkedUsername,
  linkLeetCodeAccount,
  parseLeetCodeUsername,
  subscribeToLeetCodeLink,
  unlinkLeetCodeAccount,
  type LeetCodeStats,
} from "@/lib/leetcode";

export function LeetCodeLink() {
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
  const [input, setInput] = useState("");
  const [stats, setStats] = useState<LeetCodeStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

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
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Something went wrong");
      })
      .finally(() => {
        if (!cancelled) setRefreshing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [username, refreshKey]);

  const [sync, setSync] = useState<SyncResult | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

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
        if (cancelled) return;
        setSyncError(e instanceof Error ? e.message : "Sync failed");
      });
    return () => {
      cancelled = true;
    };
  }, [username, refreshKey]);

  const loading = submitting || refreshing;

  const handleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseLeetCodeUsername(input);
    if (!parsed) {
      setError("Enter a valid LeetCode username or profile URL");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      // Verify the account exists before saving the link.
      const result = await fetchLeetCodeStats(parsed);
      setStats(result);
      setCachedStats(result);
      linkLeetCodeAccount(result.username);
      setInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setRefreshKey((k) => k + 1);
  };

  const handleUnlink = () => {
    unlinkLeetCodeAccount();
    setStats(null);
    setSync(null);
    setSyncError(null);
    setError(null);
  };

  if (!username) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Link2 className="h-4 w-4" />
            Link LeetCode
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLink} className="space-y-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="LeetCode username or profile URL"
              aria-label="LeetCode username"
              autoComplete="off"
            />
            <Button
              type="submit"
              size="sm"
              className="w-full"
              disabled={loading || !input.trim()}
            >
              {loading ? "Checking..." : "Link account"}
            </Button>
            {error && (
              <p role="alert" className="text-xs text-destructive">
                {error}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Only your public profile stats are read. No password needed, and
              the username is stored in this browser only.
            </p>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-lg">
          <a
            href={`https://leetcode.com/u/${username}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 hover:underline"
          >
            {username}
            <ExternalLink className="h-3 w-3" />
          </a>
          <span className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={handleRefresh}
              disabled={loading}
              aria-label="Refresh LeetCode stats"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={handleUnlink}
              aria-label="Unlink LeetCode account"
            >
              <Unlink className="h-3.5 w-3.5" />
            </Button>
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        {stats && (
          <>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-bold">{stats.solved.all}</span>
              <span className="text-xs text-muted-foreground">
                solved
                {stats.ranking
                  ? ` · rank #${stats.ranking.toLocaleString()}`
                  : ""}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div>
                <div className="font-semibold text-green-600">
                  {stats.solved.easy}
                </div>
                Easy
              </div>
              <div>
                <div className="font-semibold text-yellow-600">
                  {stats.solved.medium}
                </div>
                Medium
              </div>
              <div>
                <div className="font-semibold text-red-600">
                  {stats.solved.hard}
                </div>
                Hard
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.streak}-day streak · {stats.totalActiveDays} active days
            </p>
            {sync && (
              <p
                data-testid="leetcode-sync-result"
                className="rounded-md bg-muted px-2 py-1.5 text-xs"
              >
                {sync.newlyCompleted.length > 0
                  ? `Marked ${sync.newlyCompleted.length} problem${
                      sync.newlyCompleted.length === 1 ? "" : "s"
                    } completed: ${sync.newlyCompleted
                      .map((p) => p.title)
                      .join(", ")}.`
                  : sync.matched > 0
                    ? "Progress is up to date with your LeetCode solves."
                    : sync.checked === 0
                      ? "No recent accepted submissions on LeetCode to sync."
                      : `None of your ${sync.checked} most recent accepted submissions match a problem here.`}
              </p>
            )}
            {syncError && (
              <p className="text-xs text-destructive">
                Couldn&apos;t sync solved problems: {syncError}
              </p>
            )}
          </>
        )}
        {(!stats || stats.username.toLowerCase() !== username.toLowerCase()) &&
          !error && (
            <p className="text-xs text-muted-foreground">Loading stats...</p>
          )}
        <label className="flex items-start gap-2 border-t pt-3 text-xs">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={shareWithCoach}
            onChange={(e) => setShareWithCoach(e.target.checked)}
          />
          <span>
            <span className="font-medium">Use my LeetCode stats in chat</span>
            <span className="block text-muted-foreground">
              {shareWithCoach
                ? "Solved counts, topics and recent solves (never your username) are sent to Groq, the AI provider, with each message for personalised advice."
                : "Off: chat only sees your progress in this app."}
            </span>
          </span>
        </label>
      </CardContent>
    </Card>
  );
}
