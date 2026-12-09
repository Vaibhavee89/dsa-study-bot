"use client";

import { forwardRef } from "react";
import { ArrowUp, Compass, Gauge, Lightbulb, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onReset: () => void;
  onBuildPlan: () => void;
  isLoading: boolean;
  conversationStarted: boolean;
}

const chipClass =
  "inline-flex items-center justify-center gap-1 rounded-full border border-outline-variant bg-surface-container-low px-4 py-1 text-label-sm font-medium text-foreground transition-colors duration-150 ease-out hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

export const Composer = forwardRef<HTMLTextAreaElement, ComposerProps>(
  function Composer(
    {
      value,
      onChange,
      onSubmit,
      onReset,
      onBuildPlan,
      isLoading,
      conversationStarted,
    },
    ref,
  ) {
    return (
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-outline-variant bg-background">
        <div className="mx-auto flex max-w-3xl flex-col gap-2 px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={chipClass}
              onClick={onBuildPlan}
              disabled={isLoading}
            >
              <Compass className="h-4 w-4 text-primary" aria-hidden="true" />
              Build my study plan
            </button>
            <button
              type="button"
              className={chipClass}
              onClick={() =>
                onChange("Give me a hint without spoiling the code")
              }
            >
              <Lightbulb className="h-4 w-4 text-primary" aria-hidden="true" />
              Give me a hint
            </button>
            <button
              type="button"
              className={chipClass}
              onClick={() => onChange("Check my time and space complexity")}
            >
              <Gauge className="h-4 w-4 text-primary" aria-hidden="true" />
              Check complexity
            </button>
          </div>

          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            <div className="flex-1">
              <label htmlFor="chat-input" className="sr-only">
                {conversationStarted
                  ? "Ask a follow-up question"
                  : "Ask the study bot"}
              </label>
              <Textarea
                id="chat-input"
                ref={ref}
                rows={1}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder={
                  conversationStarted
                    ? "Ask a follow-up question or paste a LeetCode link..."
                    : "How can study bot help you today on your DSA journey?"
                }
                disabled={isLoading}
                className="max-h-40 min-h-10 resize-none bg-surface-container-lowest focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-primary px-4 py-2 text-[14px] leading-[22px] shadow-none dark:bg-surface-container-low"
              />
            </div>
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              disabled={isLoading || !value.trim()}
              className="h-10 w-10 shrink-0 rounded-md"
            >
              <ArrowUp className="h-5 w-5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Start new study session"
              onClick={onReset}
              disabled={isLoading}
              className="h-10 w-10 shrink-0 rounded-md bg-surface-container-low"
            >
              <RefreshCw className="h-5 w-5" />
            </Button>
          </form>
        </div>
      </div>
    );
  },
);
