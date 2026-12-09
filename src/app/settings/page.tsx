"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BrainCircuit,
  Check,
  CheckCircle2,
  Link2,
  Moon,
  Palette,
  RefreshCw,
  Sun,
  Trash2,
  Unlink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme-toggle";
import { useTheme } from "@/components/theme-provider";
import { describeSync, useLeetCodeAccount } from "@/hooks/useLeetCodeAccount";
import { usePreferences } from "@/hooks/usePreferences";
import { clearConversations } from "@/lib/chat-history";
import { resetProgress } from "@/lib/progress";
import {
  LANGUAGES,
  STRETCH_MODES,
  setPreferences,
  type Language,
  type Stretch,
} from "@/lib/preferences";
import { cn } from "@/lib/utils";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function usePrefersDark() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(DARK_QUERY);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(DARK_QUERY).matches,
    () => false,
  );
}

function SettingsCard({
  icon: Icon,
  title,
  children,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="flex w-full flex-col gap-4 rounded-md border border-outline-variant bg-card p-6">
      {title && (
        <header className="flex items-center gap-2">
          {Icon && <Icon className="h-5 w-5 text-primary" />}
          <h2 className="text-title font-semibold">{title}</h2>
        </header>
      )}
      {children}
    </article>
  );
}

function Row({
  label,
  description,
  htmlFor,
  children,
}: {
  label: string;
  description: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-1">
        <label htmlFor={htmlFor} className="text-label font-medium">
          {label}
        </label>
        <span className="text-[14px] leading-[22px] text-muted-foreground">
          {description}
        </span>
      </div>
      {children}
    </div>
  );
}

const checkboxClass =
  "h-5 w-5 shrink-0 cursor-pointer rounded-sm accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const selectClass =
  "h-10 shrink-0 rounded-md border border-outline-variant bg-surface-container-lowest px-3 text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-surface-container-low";

function AccountCard() {
  const account = useLeetCodeAccount();
  const { username, stats, error, sync, syncError, loading } = account;
  const [input, setInput] = useState("");

  if (!username) {
    return (
      <SettingsCard icon={Link2} title="LeetCode account">
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await account.link(input)) setInput("");
          }}
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="LeetCode username or profile URL"
            aria-label="LeetCode username"
            autoComplete="off"
            className="h-10 flex-1"
          />
          <Button type="submit" disabled={loading || !input.trim()}>
            {loading ? "Checking..." : "Link account"}
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-label-sm text-destructive">
            {error}
          </p>
        )}
        <p className="text-label-sm text-muted-foreground">
          Only your public profile stats are read. No password needed, and the
          username is stored in this browser only.
        </p>
      </SettingsCard>
    );
  }

  return (
    <SettingsCard>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-container font-headline text-title font-semibold uppercase text-on-primary-container"
          >
            {username.slice(0, 2)}
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h2 className="text-title font-semibold">
                {stats?.realName || username}
              </h2>
              {account.statsReady && !error && (
                <span className="rounded-full bg-surface-container px-2 py-1 text-label-sm font-medium text-primary">
                  Synced
                </span>
              )}
            </div>
            <p className="font-mono text-mono-sm tabular text-muted-foreground">
              leetcode.com/u/{username}
              {stats ? ` · ${stats.solved.all} solved` : ""}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={account.refresh}
            disabled={loading}
            className="gap-1 rounded-full bg-surface-container-low text-label-sm"
          >
            <RefreshCw
              className={cn("h-4 w-4 text-primary", loading && "animate-spin")}
            />
            Sync activity
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={account.unlink}
            aria-label="Unlink LeetCode account"
            className="gap-1 rounded-full bg-surface-container-low text-label-sm"
          >
            <Unlink className="h-4 w-4" />
            Unlink
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-label-sm text-destructive">
          {error}
        </p>
      )}
      {sync && (
        <p
          data-testid="leetcode-sync-result"
          className="rounded-md bg-muted px-3 py-2 text-label-sm"
        >
          {describeSync(sync)}
        </p>
      )}
      {syncError && (
        <p className="text-label-sm text-destructive">
          Couldn&apos;t sync solved problems: {syncError}
        </p>
      )}
      <div className="border-t border-outline-variant pt-4">
        <Row
          label="Use my LeetCode stats in chat"
          description={
            account.shareWithCoach
              ? "Solved counts, topics and recent solves (never your username) are sent to Groq, the AI provider, with each message."
              : "Off: chat only sees your progress in this app."
          }
          htmlFor="share-with-coach"
        >
          <input
            id="share-with-coach"
            type="checkbox"
            className={checkboxClass}
            checked={account.shareWithCoach}
            onChange={(e) => account.setShareWithCoach(e.target.checked)}
          />
        </Row>
      </div>
    </SettingsCard>
  );
}

function AppearanceCard() {
  const { theme, setTheme } = useTheme();
  const prefersDark = usePrefersDark();
  const isDark = theme === "dark" || (theme === "system" && prefersDark);

  const choices = [
    {
      value: "light" as const,
      label: "Light theme",
      hint: "Bright paper surface",
      icon: Sun,
      selected: !isDark,
    },
    {
      value: "dark" as const,
      label: "Dark theme",
      hint: "Low-glare deep slate",
      icon: Moon,
      selected: isDark,
    },
  ];

  return (
    <SettingsCard icon={Palette} title="Appearance">
      <div
        role="radiogroup"
        aria-label="Theme"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {choices.map(({ value, label, hint, icon: Icon, selected }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setTheme(value)}
            className={cn(
              "flex items-center justify-between gap-4 rounded-md bg-surface-container-low p-4 text-left transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected
                ? "border-2 border-primary"
                : "border border-outline-variant hover:bg-surface-container",
            )}
          >
            <span className="flex items-center gap-2">
              <Icon
                className={cn(
                  "h-5 w-5",
                  selected ? "text-primary" : "text-muted-foreground",
                )}
              />
              <span className="flex flex-col">
                <span className="text-label font-medium">{label}</span>
                <span className="text-label-sm text-muted-foreground">
                  {hint}
                </span>
              </span>
            </span>
            {selected && <CheckCircle2 className="h-5 w-5 text-primary" />}
          </button>
        ))}
      </div>
      <div className="border-t border-outline-variant pt-4">
        <Row
          label="Match system appearance"
          description="Automatically switch between light and dark themes with your OS."
          htmlFor="match-system"
        >
          <input
            id="match-system"
            type="checkbox"
            className={checkboxClass}
            checked={theme === "system"}
            onChange={(e) =>
              setTheme(e.target.checked ? "system" : isDark ? "dark" : "light")
            }
          />
        </Row>
      </div>
    </SettingsCard>
  );
}

function CoachingCard() {
  const prefs = usePreferences();

  return (
    <SettingsCard icon={BrainCircuit} title="Coaching & Hints">
      <div className="flex flex-col divide-y divide-outline-variant">
        <Row
          label="Strict no-spoiler mode"
          description="Guide with invariants, edge cases, and hints instead of full solutions."
          htmlFor="pref-strict"
        >
          <input
            id="pref-strict"
            type="checkbox"
            className={checkboxClass}
            checked={prefs.strictNoSpoiler}
            onChange={(e) =>
              setPreferences({ strictNoSpoiler: e.target.checked })
            }
          />
        </Row>
        <Row
          label="Show complexity targets"
          description="Include expected Big-O time and space bounds in recommendations."
          htmlFor="pref-complexity"
        >
          <input
            id="pref-complexity"
            type="checkbox"
            className={checkboxClass}
            checked={prefs.showComplexity}
            onChange={(e) =>
              setPreferences({ showComplexity: e.target.checked })
            }
          />
        </Row>
        <Row
          label="Preferred language"
          description="Used for syntax references and standard library hints."
          htmlFor="pref-language"
        >
          <select
            id="pref-language"
            className={selectClass}
            value={prefs.language}
            onChange={(e) =>
              setPreferences({ language: e.target.value as Language })
            }
          >
            {Object.entries(LANGUAGES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Row>
        <Row
          label="Next-problem stretch"
          description="Calibrates how challenging suggested problems should be."
          htmlFor="pref-stretch"
        >
          <select
            id="pref-stretch"
            className={selectClass}
            value={prefs.stretch}
            onChange={(e) =>
              setPreferences({ stretch: e.target.value as Stretch })
            }
          >
            {Object.entries(STRETCH_MODES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Row>
      </div>
    </SettingsCard>
  );
}

function SessionDataCard() {
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [confirmingChats, setConfirmingChats] = useState(false);
  const [chatsCleared, setChatsCleared] = useState(false);

  return (
    <SettingsCard icon={Trash2} title="Session Data">
      <Row
        label="Clear study history"
        description="Removes your progress, streak and activity saved in this browser. Your LeetCode link and preferences stay."
      >
        {confirming ? (
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirming(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                resetProgress();
                setConfirming(false);
                setCleared(true);
              }}
            >
              Yes, clear it
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="shrink-0 text-destructive"
            onClick={() => {
              setCleared(false);
              setConfirming(true);
            }}
          >
            Clear history
          </Button>
        )}
      </Row>
      {cleared && (
        <p
          role="status"
          className="flex items-center gap-1 text-label-sm text-success"
        >
          <Check className="h-4 w-4" /> Study history cleared.
        </p>
      )}
      <Row
        label="Delete saved chats"
        description="Removes every conversation saved in this browser. Your progress and preferences stay."
      >
        {confirmingChats ? (
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmingChats(false)}
            >
              Keep chats
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                clearConversations();
                setConfirmingChats(false);
                setChatsCleared(true);
              }}
            >
              Yes, delete chats
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="shrink-0 text-destructive"
            onClick={() => {
              setChatsCleared(false);
              setConfirmingChats(true);
            }}
          >
            Delete chats
          </Button>
        )}
      </Row>
      {chatsCleared && (
        <p
          role="status"
          className="flex items-center gap-1 text-label-sm text-success"
        >
          <Check className="h-4 w-4" /> Saved chats deleted.
        </p>
      )}
    </SettingsCard>
  );
}

export default function SettingsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-outline-variant bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              aria-label="Back to chat"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-outline-variant bg-surface-container-low text-muted-foreground transition-colors duration-150 ease-out hover:bg-surface-container hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <span className="font-headline text-title font-semibold">
              Settings
            </span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-8">
        <section className="flex flex-col gap-1">
          <h1 className="text-headline font-semibold">Study Preferences</h1>
          <p className="max-w-prose text-pretty text-[14px] leading-[22px] text-muted-foreground">
            Manage your LeetCode profile sync, coaching style, and light or dark
            appearance.
          </p>
        </section>
        <AccountCard />
        <AppearanceCard />
        <CoachingCard />
        <SessionDataCard />
      </main>
    </div>
  );
}
