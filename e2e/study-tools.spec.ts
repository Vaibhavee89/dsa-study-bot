import { test, expect } from "@playwright/test";

test.describe("Study tools", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open study tools" }).click();
    await page.getByRole("tab", { name: "Study" }).click();
  });

  test("quiz modal opens as a dialog, answers a question and closes on Escape", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Take a Quiz" }).click();
    const dialog = page.getByRole("dialog", { name: "Quick Quiz" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Question 1 of 5/)).toBeVisible();

    await dialog.getByRole("button", { name: /^A/ }).click();
    await expect(dialog.getByText(/Correct!|Not quite right/)).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Next" })).toBeEnabled();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("flashcard modal flips a card and closes with the close button", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Review Flashcards" }).click();
    const dialog = page.getByRole("dialog", { name: "DSA Flashcards" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Click to reveal answer")).toBeVisible();
    await dialog.getByText("Click to reveal answer").click();
    await expect(dialog.getByText("Click to reveal answer")).toBeHidden();

    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
  });
});

test("dashboard renders the redesigned sections", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Analytics Dashboard" }),
  ).toBeVisible();
  await expect(page.getByLabel("Key metrics")).toBeVisible();
  await expect(page.getByLabel("30-day activity heatmap")).toBeVisible();
  await expect(page.getByText("Difficulty Progress")).toBeVisible();
  await page.getByRole("link", { name: "Back to chat" }).click();
  await expect(page).toHaveURL("/");
});

test.describe("Practice signals feed the dashboard", () => {
  test("a quiz answer and a flashcard review show up on the dashboard", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open study tools" }).click();
    await page.getByRole("tab", { name: "Study" }).click();

    // Answer one quiz question.
    await page.getByRole("button", { name: "Take a Quiz" }).click();
    const quiz = page.getByRole("dialog", { name: "Quick Quiz" });
    await quiz.getByRole("button", { name: /^A/ }).click();
    await page.keyboard.press("Escape");

    // Review one flashcard as "Again": it is due again straight away.
    await page.getByRole("button", { name: "Review Flashcards" }).click();
    const deck = page.getByRole("dialog", { name: "DSA Flashcards" });
    await deck.getByRole("button", { name: "Show answer" }).click();
    await deck.getByRole("button", { name: "Again" }).click();
    await expect(deck.getByText("0 got it · 1 to review again")).toBeVisible();
    await page.keyboard.press("Escape");

    // The sidebar badge counts the card that is due.
    await expect(page.getByTestId("due-cards-badge")).toHaveText("1 due");

    await page.goto("/dashboard");
    const card = page.locator("[data-slot=card]", {
      hasText: "Quizzes & Flashcards",
    });
    await expect(card.getByText("1 question answered")).toBeVisible();
    await expect(card.getByText("cards due for review")).toBeVisible();
  });

  test("clearing history in Settings also clears practice signals", async ({
    page,
  }) => {
    await page.goto("/");
    await page.evaluate(() =>
      localStorage.setItem(
        "dsa-study-bot-study-signals",
        JSON.stringify({
          quiz: { graph: { answered: 4, correct: 1, lastAt: 1 } },
          cards: {},
        }),
      ),
    );
    await page.goto("/dashboard");
    await expect(page.getByText("4 questions answered")).toBeVisible();

    await page.goto("/settings");
    await page.getByRole("button", { name: "Clear history" }).click();
    await page.getByRole("button", { name: "Yes, clear it" }).click();
    await page.goto("/dashboard");
    await expect(
      page.getByText(/Take a quiz or review flashcards/),
    ).toBeVisible();
  });
});
