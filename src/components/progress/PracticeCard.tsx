"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useStudySignals } from "@/hooks/useStudySignals";
import {
  MIN_QUIZ_ANSWERS,
  summarizePractice,
  type QuizTopicSummary,
} from "@/lib/learner-profile";
import { cn } from "@/lib/utils";

function TopicBar({
  topic,
  tone,
}: {
  topic: QuizTopicSummary;
  tone: "weak" | "strong";
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-label font-medium">{topic.name}</span>
        <span className="text-mono-sm text-muted-foreground tabular">
          {topic.accuracy}% · {topic.answered} answers
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            tone === "weak" ? "bg-warning" : "bg-success",
          )}
          style={{ width: `${topic.accuracy}%` }}
        />
      </div>
    </div>
  );
}

/** Quiz accuracy and flashcard review status: the signals the coach uses. */
export function PracticeCard() {
  const practice = summarizePractice(useStudySignals());
  const hasActivity = practice.quizAnswered > 0 || practice.cardsReviewed > 0;

  return (
    <Card className="py-6">
      <CardHeader className="px-6">
        <CardTitle>Quizzes &amp; Flashcards</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5 px-6">
        {!hasActivity ? (
          <p className="text-[14px] leading-[22px] text-muted-foreground">
            Take a quiz or review flashcards from the study tools. Your results
            show your weak topics here, and the coach uses them in your study
            plan.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="text-headline font-bold tabular">
                  {practice.quizAccuracy === null
                    ? "–"
                    : `${practice.quizAccuracy}%`}
                </div>
                <div className="text-label-sm text-muted-foreground">
                  {practice.quizAnswered} question
                  {practice.quizAnswered === 1 ? "" : "s"} answered
                </div>
              </div>
              <div>
                <div className="text-headline font-bold tabular">
                  {practice.cardsLearned}
                </div>
                <div className="text-label-sm text-muted-foreground">
                  of {practice.cardsReviewed} cards well learned
                </div>
              </div>
              <div>
                <div className="text-headline font-bold tabular">
                  {practice.cardsDue}
                </div>
                <div className="text-label-sm text-muted-foreground">
                  cards due for review
                </div>
              </div>
            </div>

            {practice.weakTopics.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-label font-semibold">Needs work</h3>
                {practice.weakTopics.map((t) => (
                  <TopicBar key={t.key} topic={t} tone="weak" />
                ))}
              </div>
            )}
            {practice.strongTopics.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-label font-semibold">Going well</h3>
                {practice.strongTopics.map((t) => (
                  <TopicBar key={t.key} topic={t} tone="strong" />
                ))}
              </div>
            )}
            {practice.weakTopics.length === 0 &&
              practice.strongTopics.length === 0 && (
                <p className="text-label-sm text-muted-foreground">
                  Answer at least {MIN_QUIZ_ANSWERS} questions in a topic to see
                  how you are doing there.
                </p>
              )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
