"use client";

import { useState } from "react";
import { CheckCircle2, XCircle, Lightbulb } from "lucide-react";
import { QuizQuestion } from "@/data/quizzes";
import { DIFFICULTY_BADGE } from "@/lib/difficulty-style";
import { cn } from "@/lib/utils";

interface QuizCardProps {
  question: QuizQuestion;
  questionNumber: number;
  totalQuestions: number;
  onAnswer: (answerIndex: number) => void;
  selectedAnswer?: number;
}

export function QuizCard({
  question,
  questionNumber,
  totalQuestions,
  onAnswer,
  selectedAnswer,
}: QuizCardProps) {
  const [selected, setSelected] = useState<number | null>(
    selectedAnswer ?? null,
  );
  const hasAnswered = selected !== null;
  const isCorrect = selected === question.correctAnswer;

  const handleSelect = (index: number) => {
    if (hasAnswered) return;
    setSelected(index);
    onAnswer(index);
  };

  const getOptionStyle = (index: number) => {
    if (!hasAnswered) {
      return "border-outline-variant bg-card hover:bg-surface-container-low hover:border-primary/40 cursor-pointer";
    }
    if (index === question.correctAnswer) {
      return "border-success bg-success/10 text-foreground";
    }
    if (index === selected) {
      return "border-destructive bg-destructive/10 text-foreground";
    }
    return "border-outline-variant opacity-50";
  };

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-label text-muted-foreground tabular">
            Question {questionNumber} of {totalQuestions}
          </span>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-label-sm font-semibold capitalize",
              DIFFICULTY_BADGE[question.difficulty],
            )}
          >
            {question.difficulty}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={totalQuestions}
          aria-valuenow={questionNumber}
          className="h-1.5 overflow-hidden rounded-full bg-surface-container-high"
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${(questionNumber / totalQuestions) * 100}%` }}
          />
        </div>
      </div>

      <h3 className="text-title font-semibold leading-snug">
        {question.question}
      </h3>

      <div className="space-y-2">
        {question.options.map((option, index) => (
          <button
            key={index}
            onClick={() => handleSelect(index)}
            disabled={hasAnswered}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              getOptionStyle(index),
            )}
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-outline-variant text-mono-sm">
              {String.fromCharCode(65 + index)}
            </span>
            <span className="flex-1 text-[15px]">{option}</span>
            {hasAnswered && index === question.correctAnswer && (
              <CheckCircle2 className="h-5 w-5 text-success" />
            )}
            {hasAnswered &&
              index === selected &&
              index !== question.correctAnswer && (
                <XCircle className="h-5 w-5 text-destructive" />
              )}
          </button>
        ))}
      </div>

      {hasAnswered && (
        <div
          className={cn(
            "rounded-lg border p-4",
            isCorrect
              ? "border-success/30 bg-success/10"
              : "border-warning/30 bg-warning/10",
          )}
        >
          <div className="flex items-start gap-2">
            <Lightbulb className="mt-0.5 h-5 w-5 text-muted-foreground" />
            <div>
              <p className="mb-1 font-semibold">
                {isCorrect ? "Correct!" : "Not quite right"}
              </p>
              <p className="text-[14px] leading-[22px] text-muted-foreground">
                {question.explanation}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
