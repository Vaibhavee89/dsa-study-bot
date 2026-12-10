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

  test("modal keeps focus inside and returns it to the opener on close", async ({
    page,
  }) => {
    const opener = page.getByRole("button", { name: "Review Flashcards" });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: "DSA Flashcards" });
    await expect(dialog).toBeVisible();

    const insideDialog = () =>
      page.evaluate(() =>
        Boolean(document.activeElement?.closest('[role="dialog"]')),
      );
    await expect.poll(insideDialog).toBe(true);
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      expect(await insideDialog()).toBe(true);
    }
    await page.keyboard.press("Shift+Tab");
    expect(await insideDialog()).toBe(true);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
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

test.describe("Study plan checklist", () => {
  test("creates a plan that ticks itself off and shows in the sidebar", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    const card = page.locator("#study-plan");
    await expect(
      card.getByRole("button", { name: "Create my plan" }),
    ).toBeVisible();
    await card.getByRole("button", { name: "Create my plan" }).click();
    await expect(card.getByTestId("plan-progress")).toHaveText(
      /^0 of \d+ done$/,
    );
    await expect(
      card.getByRole("list").getByRole("listitem").first(),
    ).toBeVisible();

    // Complete the first planned problem as if synced from LeetCode.
    const firstId = await page.evaluate(() => {
      const plan = JSON.parse(
        localStorage.getItem("dsa-study-bot-study-plan")!,
      );
      const id: string = plan.items[0].id;
      const progress = {
        dayStreak: 0,
        lastActiveDate: "",
        totalProblemsAttempted: 1,
        totalProblemsCompleted: 1,
        problems: {
          [id]: {
            problemId: id,
            status: "completed",
            attempts: 1,
            lastAttempted: "2026-12-01",
            hintsUsed: [],
          },
        },
        topicProgress: {},
      };
      localStorage.setItem("dsa-study-bot-progress", JSON.stringify(progress));
      return id;
    });
    expect(firstId).toBeTruthy();

    await page.reload();
    await expect(
      page.locator("#study-plan").getByTestId("plan-progress"),
    ).toHaveText(/^1 of \d+ done$/);

    // The sidebar shows the same plan.
    await page.goto("/");
    await page.getByRole("button", { name: "Open study tools" }).click();
    await page.getByRole("tab", { name: "Study" }).click();
    await expect(page.getByTestId("plan-summary-progress")).toHaveText(
      /^1 of \d+ done$/,
    );
    await expect(
      page.getByRole("link", { name: "Open full plan" }),
    ).toHaveAttribute("href", "/dashboard#study-plan");
  });

  test("deleting the plan removes it and offers to create a new one", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    const card = page.locator("#study-plan");
    await card.getByRole("button", { name: "Create my plan" }).click();
    await card.getByRole("button", { name: "Delete" }).click();
    await expect(
      card.getByRole("button", { name: "Create my plan" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() =>
        localStorage.getItem("dsa-study-bot-study-plan"),
      ),
    ).toBeNull();
  });

  test("clearing study history in Settings deletes the plan", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await page
      .locator("#study-plan")
      .getByRole("button", { name: "Create my plan" })
      .click();
    await page.goto("/settings");
    await page.getByRole("button", { name: "Clear history" }).click();
    await page.getByRole("button", { name: "Yes, clear it" }).click();
    await page.goto("/dashboard");
    await expect(
      page
        .locator("#study-plan")
        .getByRole("button", { name: "Create my plan" }),
    ).toBeVisible();
  });
});
