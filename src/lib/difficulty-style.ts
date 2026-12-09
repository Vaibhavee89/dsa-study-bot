export type Difficulty = "easy" | "medium" | "hard";

/** Tonal badge classes for a difficulty, using the design-system status tokens. */
export const DIFFICULTY_BADGE: Record<Difficulty, string> = {
  easy: "bg-success/15 text-success",
  medium: "bg-warning/15 text-warning",
  hard: "bg-destructive/15 text-destructive",
};

/** Text color for a difficulty label. */
export const DIFFICULTY_TEXT: Record<Difficulty, string> = {
  easy: "text-success",
  medium: "text-warning",
  hard: "text-destructive",
};

/** Solid fill for a difficulty progress bar. */
export const DIFFICULTY_FILL: Record<Difficulty, string> = {
  easy: "bg-success",
  medium: "bg-warning",
  hard: "bg-destructive",
};
