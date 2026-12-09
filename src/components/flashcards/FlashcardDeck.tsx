"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Flashcard } from "@/data/flashcards";
import { TopicSlug } from "@/data/types";
import { DIFFICULTY_BADGE } from "@/lib/difficulty-style";
import { recordCardReview, selectFlashcards } from "@/lib/study-signals";
import { cn } from "@/lib/utils";

interface FlashcardDeckProps {
  topic?: TopicSlug;
  count?: number;
}

export function FlashcardDeck({ topic, count = 10 }: FlashcardDeckProps) {
  // Cards that are due for review come first, then new ones.
  const [cards, setCards] = useState<Flashcard[]>(() =>
    selectFlashcards({ count, topic }),
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [ratings, setRatings] = useState<Record<string, "again" | "good">>({});

  const currentCard = cards[currentIndex];

  const handleFlip = () => setIsFlipped(!isFlipped);

  const handleNext = () => {
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setIsFlipped(false);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setIsFlipped(false);
    }
  };

  const handleShuffle = () => {
    setCards(selectFlashcards({ count, topic }));
    setCurrentIndex(0);
    setIsFlipped(false);
    setRatings({});
  };

  const handleRate = (rating: "again" | "good") => {
    recordCardReview(currentCard.id, rating);
    setRatings((prev) => ({ ...prev, [currentCard.id]: rating }));
    handleNext();
  };

  const progress = ((currentIndex + 1) / cards.length) * 100;
  const goodCount = Object.values(ratings).filter((r) => r === "good").length;
  const againCount = Object.values(ratings).length - goodCount;

  return (
    <div className="space-y-4">
      {/* Progress bar */}
      <div className="flex items-center gap-4">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-container-high">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-label text-muted-foreground tabular">
          {currentIndex + 1} / {cards.length}
        </span>
      </div>

      {/* Flashcard */}
      <div
        className="relative h-64 cursor-pointer perspective-1000"
        onClick={handleFlip}
      >
        <div
          className={cn(
            "absolute inset-0 transition-transform duration-500 transform-style-3d",
            isFlipped && "rotate-y-180",
          )}
        >
          {/* Front */}
          <div
            className={cn(
              "absolute inset-0 backface-hidden flex flex-col items-center justify-center rounded-xl border border-outline-variant bg-surface-container-low p-6 text-center",
              isFlipped && "invisible",
            )}
          >
            <span
              className={cn(
                "mb-4 rounded-full px-2.5 py-0.5 text-label-sm font-semibold",
                DIFFICULTY_BADGE[currentCard.difficulty],
              )}
            >
              {currentCard.topic}
            </span>
            <p className="text-title font-semibold">{currentCard.front}</p>
            <p className="mt-4 text-label text-muted-foreground">
              Click to reveal answer
            </p>
          </div>

          {/* Back */}
          <div
            className={cn(
              "absolute inset-0 backface-hidden rotate-y-180 flex flex-col items-center justify-center overflow-y-auto rounded-xl border border-primary/30 bg-surface-container p-6 text-center",
              !isFlipped && "invisible",
            )}
          >
            <p className="whitespace-pre-line text-[15px] leading-[24px]">
              {currentCard.back}
            </p>
          </div>
        </div>
      </div>

      {/* Rating (after the answer is shown) */}
      <div className="flex min-h-9 items-center justify-center gap-2">
        {isFlipped ? (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleRate("again")}
            >
              Again
            </Button>
            <Button size="sm" onClick={() => handleRate("good")}>
              Got it
            </Button>
          </>
        ) : (
          <Button variant="outline" size="sm" onClick={handleFlip}>
            Show answer
          </Button>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous card"
          onClick={handlePrev}
          disabled={currentIndex === 0}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          aria-label="Load a fresh set of cards"
          onClick={handleShuffle}
        >
          <Shuffle className="h-4 w-4" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          aria-label="Next card"
          onClick={handleNext}
          disabled={currentIndex === cards.length - 1}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Stats */}
      <div className="text-center text-label text-muted-foreground tabular">
        {goodCount} got it · {againCount} to review again
      </div>
    </div>
  );
}
