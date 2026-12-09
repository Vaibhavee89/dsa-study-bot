"use client";

import { useState } from "react";
import { ExternalLink, Link2, RefreshCw, Unlink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { describeSync, useLeetCodeAccount } from "@/hooks/useLeetCodeAccount";

export function LeetCodeLink() {
  const account = useLeetCodeAccount();
  const { username, stats, error, sync, syncError, loading } = account;
  const [input, setInput] = useState("");

  const handleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await account.link(input)) setInput("");
  };

  if (!username) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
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
              <p role="alert" className="text-label-sm text-destructive">
                {error}
              </p>
            )}
            <p className="text-label-sm text-muted-foreground">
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
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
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
              onClick={account.refresh}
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
              onClick={account.unlink}
              aria-label="Unlink LeetCode account"
            >
              <Unlink className="h-3.5 w-3.5" />
            </Button>
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && (
          <p role="alert" className="text-label-sm text-destructive">
            {error}
          </p>
        )}
        {stats && (
          <>
            <div className="flex items-baseline justify-between">
              <span className="text-display-mobile font-bold tabular">
                {stats.solved.all}
              </span>
              <span className="text-label-sm text-muted-foreground">
                solved
                {stats.ranking
                  ? ` · rank #${stats.ranking.toLocaleString()}`
                  : ""}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-label-sm">
              <div>
                <div className="font-semibold text-success tabular">
                  {stats.solved.easy}
                </div>
                Easy
              </div>
              <div>
                <div className="font-semibold text-warning tabular">
                  {stats.solved.medium}
                </div>
                Medium
              </div>
              <div>
                <div className="font-semibold text-destructive tabular">
                  {stats.solved.hard}
                </div>
                Hard
              </div>
            </div>
            <p className="text-label-sm text-muted-foreground">
              {stats.streak}-day streak · {stats.totalActiveDays} active days
            </p>
            {sync && (
              <p
                data-testid="leetcode-sync-result"
                className="rounded-md bg-surface-container-high px-2 py-1.5 text-label-sm"
              >
                {describeSync(sync)}
              </p>
            )}
            {syncError && (
              <p className="text-label-sm text-destructive">
                Couldn&apos;t sync solved problems: {syncError}
              </p>
            )}
          </>
        )}
        {!account.statsReady && !error && (
          <p className="text-label-sm text-muted-foreground">
            Loading stats...
          </p>
        )}
        <label className="flex items-start gap-2 border-t border-outline-variant pt-3 text-label-sm">
          <input
            type="checkbox"
            className="mt-0.5 accent-primary"
            checked={account.shareWithCoach}
            onChange={(e) => account.setShareWithCoach(e.target.checked)}
          />
          <span>
            <span className="font-medium">Use my LeetCode stats in chat</span>
            <span className="block text-muted-foreground">
              {account.shareWithCoach
                ? "Solved counts, topics and recent solves (never your username) are sent to Groq, the AI provider, with each message for personalised advice."
                : "Off: chat only sees your progress in this app."}
            </span>
          </span>
        </label>
      </CardContent>
    </Card>
  );
}
