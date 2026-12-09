import { test, expect } from "@playwright/test";

test.describe("Settings", () => {
  test("is reachable from the chat header and links back", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Settings" }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(
      page.getByRole("heading", { name: "Study Preferences" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Back to chat" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("theme choice switches the theme and persists", async ({ page }) => {
    await page.goto("/settings");
    await page.getByRole("radio", { name: /Dark theme/ }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.getByRole("radio", { name: /Dark theme/ })).toBeChecked();

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);

    await page.getByRole("radio", { name: /Light theme/ }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("match system appearance follows the OS", async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: "dark" });
    const page = await context.newPage();
    await page.goto("/settings");
    await page.getByLabel("Match system appearance").check();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.getByRole("radio", { name: /Dark theme/ })).toBeChecked();
    await context.close();
  });

  test("coaching preferences persist and reach the chat request", async ({
    page,
  }) => {
    await page.goto("/settings");
    await page.getByLabel("Strict no-spoiler mode").uncheck();
    await page.getByLabel("Preferred language").selectOption("cpp");
    await page.getByLabel("Next-problem stretch").selectOption("hard-prep");

    await page.reload();
    await expect(page.getByLabel("Strict no-spoiler mode")).not.toBeChecked();
    await expect(page.getByLabel("Preferred language")).toHaveValue("cpp");

    let body: { preferences: Record<string, unknown> } | null = null;
    await page.route("**/api/chat", async (route) => {
      body = route.request().postDataJSON();
      await route.fulfill({ contentType: "text/plain", body: "ok" });
    });
    await page.goto("/");
    await expect(page.getByText("Full-help mode")).toBeVisible();
    await page.getByPlaceholder(/How can study bot help you/i).fill("hello");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("assistant-message").last()).toContainText(
      "ok",
    );
    expect(body!.preferences).toMatchObject({
      strictNoSpoiler: false,
      language: "cpp",
      stretch: "hard-prep",
    });
  });

  test("clear history needs confirmation and wipes local progress", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem("seeded")) {
        localStorage.setItem("seeded", "1");
        localStorage.setItem(
          "dsa-study-bot-progress",
          JSON.stringify({ dayStreak: 3 }),
        );
      }
    });
    await page.goto("/settings");

    await page.getByRole("button", { name: "Clear history" }).click();
    expect(
      await page.evaluate(() => localStorage.getItem("dsa-study-bot-progress")),
    ).not.toBeNull();

    await page.getByRole("button", { name: "Cancel" }).click();
    expect(
      await page.evaluate(() => localStorage.getItem("dsa-study-bot-progress")),
    ).not.toBeNull();

    await page.getByRole("button", { name: "Clear history" }).click();
    await page.getByRole("button", { name: "Yes, clear it" }).click();
    await expect(page.getByText("Study history cleared.")).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem("dsa-study-bot-progress")),
    ).toBeNull();
  });

  test("links a LeetCode account from settings and shows sync status", async ({
    page,
  }) => {
    await page.route("**/api/leetcode?**", (route) =>
      route.fulfill({
        json: {
          username: "someone",
          realName: "Some One",
          avatar: null,
          ranking: 10,
          solved: { all: 52, easy: 30, medium: 20, hard: 2 },
          streak: 1,
          totalActiveDays: 9,
          topics: [],
          contest: null,
          languages: [],
          fetchedAt: "2026-12-01T00:00:00.000Z",
        },
      }),
    );
    await page.route("**/api/leetcode/submissions**", (route) =>
      route.fulfill({
        json: {
          submissions: [
            {
              title: "Two Sum",
              titleSlug: "two-sum",
              solvedAt: "2026-11-01T10:00:00.000Z",
            },
          ],
        },
      }),
    );

    await page.goto("/settings");
    await page.getByLabel("LeetCode username").fill("someone");
    await page.getByRole("button", { name: "Link account" }).click();

    await expect(page.getByRole("heading", { name: "Some One" })).toBeVisible();
    await expect(page.getByText("Synced")).toBeVisible();
    await expect(
      page.getByText(/leetcode.com\/u\/someone · 52 solved/),
    ).toBeVisible();
    await expect(page.getByTestId("leetcode-sync-result")).toContainText(
      "Marked 1 problem completed: Two Sum",
    );

    await page.getByRole("button", { name: "Unlink LeetCode account" }).click();
    await expect(page.getByLabel("LeetCode username")).toBeVisible();
  });
});
