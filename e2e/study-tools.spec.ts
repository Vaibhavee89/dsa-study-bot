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
