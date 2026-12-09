"use client";

import Link from "next/link";
import { Settings, Shield, ShieldOff } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { usePreferences } from "@/hooks/usePreferences";

export function ChatHeader() {
  const { strictNoSpoiler } = usePreferences();
  const Icon = strictNoSpoiler ? Shield : ShieldOff;

  return (
    <header className="sticky top-0 z-20 border-b border-outline-variant bg-background">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
        {/* The sidebar toggle is fixed over the left edge of this header. */}
        <div className="flex items-center gap-2 pl-12">
          <Link
            href="/settings"
            title="Change in Settings"
            className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-container-low px-4 py-1 transition-colors duration-150 ease-out hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="text-label-sm font-medium text-muted-foreground">
              {strictNoSpoiler ? "No-spoiler mode" : "Full-help mode"}
            </span>
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/settings"
            aria-label="Settings"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-outline-variant bg-surface-container-low text-muted-foreground transition-colors duration-150 ease-out hover:bg-surface-container hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Settings className="h-5 w-5" />
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
