"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Brain,
  Layers,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Compass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LeetCodeLink } from "@/components/leetcode";
import { PlanSummary } from "@/components/progress/PlanSummary";
import { ChatHistoryList } from "@/components/chat/ChatHistoryList";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StreakCard } from "@/components/progress/StreakCard";
import { StreakCalendar } from "@/components/progress/StreakCalendar";
import { TopicProgress } from "@/components/progress/TopicProgress";
import { DailyChallenge } from "@/components/daily/DailyChallenge";
import { QuizModal } from "@/components/quiz/QuizModal";
import { FlashcardDeck } from "@/components/flashcards/FlashcardDeck";
import { Modal } from "@/components/ui/modal";
import { useStudySignals } from "@/hooks/useStudySignals";
import { countDueCards } from "@/lib/study-signals";
import { cn } from "@/lib/utils";
import { ArrayVisualizer } from "@/components/visualizer";

const TABS = [
  { id: "progress", label: "Progress" },
  { id: "study", label: "Study" },
  { id: "visualize", label: "Visualize" },
  { id: "chats", label: "Chats" },
] as const;

interface StudySidebarProps {
  onSelectProblem?: (problem: string) => void;
  onBuildPlan?: () => void;
  /** Saved-chat controls; the Chats tab is shown when these are provided. */
  chats?: {
    activeId: string | null;
    disabled?: boolean;
    onSelect: (id: string) => void;
    onDelete: (id: string) => void;
    onNew: () => void;
  };
}

export function StudySidebar({
  onSelectProblem,
  onBuildPlan,
  chats,
}: StudySidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [showFlashcards, setShowFlashcards] = useState(false);
  const signals = useStudySignals();
  // Computed in an effect-free way; the badge refreshes when signals change.
  const dueCards = countDueCards(signals);
  const [activeTab, setActiveTab] =
    useState<(typeof TABS)[number]["id"]>("progress");

  return (
    <>
      {/* Toggle Button */}
      <Button
        variant="outline"
        size="icon"
        aria-label={isOpen ? "Close study tools" : "Open study tools"}
        className={cn(
          "fixed top-4 left-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] z-50 h-10 w-10 rounded-md bg-surface-container-low text-muted-foreground transition-all duration-300 hover:bg-surface-container hover:text-foreground",
          isOpen && "left-[340px]",
        )}
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? (
          <ChevronLeft className="h-4 w-4" />
        ) : (
          <ChevronRight className="h-4 w-4" />
        )}
      </Button>

      {/* Sidebar */}
      <aside
        aria-label="Study tools"
        className={cn(
          "fixed left-0 top-0 z-40 h-full w-[320px] overflow-y-auto border-r border-outline-variant bg-background transition-transform duration-300",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="space-y-4 p-4">
          <div className="flex items-center justify-between pt-1">
            <h2 className="text-title font-semibold">Study Tools</h2>
            <Link
              href="/dashboard"
              aria-label="Open analytics dashboard"
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-container-high hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BarChart3 className="h-[18px] w-[18px]" />
            </Link>
          </div>

          {/* Segmented tabs */}
          <div
            role="tablist"
            aria-label="Study tools sections"
            className="flex gap-1 rounded-lg bg-surface-container-high p-1"
          >
            {TABS.filter(({ id }) => id !== "chats" || chats).map(
              ({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  onClick={() => setActiveTab(id)}
                  className={cn(
                    "flex-1 rounded-md px-1 py-1.5 text-label-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    activeTab === id
                      ? "bg-card text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              ),
            )}
          </div>

          {activeTab === "progress" && (
            <div className="space-y-4">
              <LeetCodeLink />
              <StreakCard />
              <StreakCalendar days={21} />
              <TopicProgress />
            </div>
          )}

          {activeTab === "study" && (
            <div className="space-y-4">
              <DailyChallenge
                onSelectProblem={(problem) => {
                  onSelectProblem?.(problem);
                  setIsOpen(false);
                }}
              />

              <PlanSummary />

              <Card>
                <CardHeader>
                  <CardTitle>Quick Practice</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {onBuildPlan && (
                    <Button
                      className="w-full justify-start"
                      onClick={() => {
                        onBuildPlan();
                        setIsOpen(false);
                      }}
                    >
                      <Compass className="mr-2 h-4 w-4" />
                      Build my Study Plan
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setShowQuiz(true)}
                  >
                    <Brain className="mr-2 h-4 w-4" />
                    Take a Quiz
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setShowFlashcards(true)}
                  >
                    <Layers className="mr-2 h-4 w-4" />
                    Review Flashcards
                    {dueCards > 0 && (
                      <span
                        data-testid="due-cards-badge"
                        className="ml-auto rounded-full bg-primary px-2 py-0.5 text-label-sm font-semibold text-primary-foreground tabular"
                      >
                        {dueCards} due
                      </span>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => {
                      onSelectProblem?.(
                        "Can you give me a random DSA problem to practice?",
                      );
                      setIsOpen(false);
                    }}
                  >
                    <BookOpen className="mr-2 h-4 w-4" />
                    Random Problem
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === "chats" && chats && (
            <ChatHistoryList
              activeId={chats.activeId}
              disabled={chats.disabled}
              onSelect={(id) => {
                chats.onSelect(id);
                setIsOpen(false);
              }}
              onDelete={chats.onDelete}
              onNew={() => {
                chats.onNew();
                setIsOpen(false);
              }}
            />
          )}

          {activeTab === "visualize" && (
            <div className="space-y-4">
              <ArrayVisualizer />
            </div>
          )}
        </div>
      </aside>

      {/* Quiz Modal */}
      <QuizModal
        isOpen={showQuiz}
        onClose={() => setShowQuiz(false)}
        questionCount={5}
      />

      {/* Flashcards Modal */}
      {showFlashcards && (
        <Modal title="DSA Flashcards" onClose={() => setShowFlashcards(false)}>
          <FlashcardDeck count={10} />
        </Modal>
      )}
    </>
  );
}
