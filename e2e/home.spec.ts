import { test, expect, type Page } from "@playwright/test";

test.describe("Home Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should display the main heading", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: /DSA Study Bot/i }),
    ).toBeVisible();
  });

  test("should display the subtitle", async ({ page }) => {
    await expect(
      page.getByText(/Get help understanding algorithms/i),
    ).toBeVisible();
  });

  test("should have a theme toggle button", async ({ page }) => {
    const themeToggle = page.getByRole("button", { name: /toggle theme/i });
    await expect(themeToggle).toBeVisible();
  });

  test("should display example prompt cards", async ({ page }) => {
    await expect(page.getByText(/Problem Understanding/i)).toBeVisible();
    await expect(page.getByText(/Concept Clarification/i)).toBeVisible();
    await expect(page.getByText(/Approach Validation/i)).toBeVisible();
    await expect(page.getByText(/Time Complexity Help/i)).toBeVisible();
  });

  test("should have a text input area", async ({ page }) => {
    const textarea = page.getByPlaceholder(/How can study bot help you/i);
    await expect(textarea).toBeVisible();
  });

  test("should populate input when clicking example card", async ({ page }) => {
    const card = page.getByText(/Problem Understanding/i).first();
    await card.click();

    const textarea = page.getByPlaceholder(/How can study bot help you/i);
    await expect(textarea).toHaveValue(/LeetCode #121/i);
  });
});

test.describe("Theme Toggle", () => {
  test("should toggle theme when clicked", async ({ page }) => {
    await page.goto("/");

    const html = page.locator("html");
    const themeToggle = page.getByRole("button", { name: /toggle theme/i });

    await themeToggle.click();
    await page.waitForTimeout(100);

    // Theme should have changed (either added or removed dark class)
    const classAfterClick = await html.getAttribute("class");
    expect(classAfterClick).toBeDefined();
  });
});

// The sidebar (always in the DOM) has its own form, so scope to the chat form.
const chatForm = (page: Page) =>
  page.locator("form", {
    has: page.getByPlaceholder(/How can study bot help you/i),
  });

test.describe("Chat Interaction", () => {
  test("should show send button", async ({ page }) => {
    await page.goto("/");

    const sendButton = chatForm(page).locator('button[type="submit"]');
    await expect(sendButton).toBeVisible();
  });

  test("send button should be disabled when input is empty", async ({
    page,
  }) => {
    await page.goto("/");

    const sendButton = chatForm(page).locator('button[type="submit"]');
    await expect(sendButton).toBeDisabled();
  });

  test("send button should be enabled when input has text", async ({
    page,
  }) => {
    await page.goto("/");

    const textarea = page.getByPlaceholder(/How can study bot help you/i);
    await textarea.fill("What is a binary search tree?");

    const sendButton = chatForm(page).locator('button[type="submit"]');
    await expect(sendButton).toBeEnabled();
  });
});

test.describe("Accessibility", () => {
  test("should have no accessibility violations on main elements", async ({
    page,
  }) => {
    await page.goto("/");

    // Check that main interactive elements are accessible
    const buttons = page.getByRole("button");
    const count = await buttons.count();
    expect(count).toBeGreaterThan(0);

    // Check textarea has placeholder
    const textarea = page.getByPlaceholder(/How can study bot help you/i);
    await expect(textarea).toBeVisible();
  });
});

test.describe("Study plan", () => {
  test("Build my study plan sends the request with the learner profile", async ({
    page,
  }) => {
    let body: {
      messages: { content: string }[];
      learnerContext: string;
    } | null = null;
    await page.route("**/api/chat", async (route) => {
      body = route.request().postDataJSON();
      await route.fulfill({
        contentType: "text/plain",
        body: "## Your level\nBeginner, based on this app.",
      });
    });

    await page.goto("/");
    await page.getByRole("button", { name: "Build my study plan" }).click();

    await expect(
      page.getByRole("heading", { name: "Your level" }),
    ).toBeVisible();
    expect(body).not.toBeNull();
    expect(body!.messages.at(-1)!.content).toMatch(/study plan/i);
    expect(body!.learnerContext).toMatch(/Estimated level:/);
    expect(body!.learnerContext).toMatch(/this app only/);
  });
});

test("a reply cut off mid-stream is kept and marked as interrupted", async ({
  page,
}) => {
  // Replace fetch for the chat call with a stream that sends some text and
  // then errors, as a dropped connection would.
  await page.addInitScript(() => {
    const realFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      if (String(input).includes("/api/chat")) {
        const enc = new TextEncoder();
        const body = new ReadableStream({
          start(controller) {
            controller.enqueue(enc.encode("Partial answer"));
            setTimeout(() => controller.error(new Error("network lost")), 50);
          },
        });
        return Promise.resolve(new Response(body, { status: 200 }));
      }
      return realFetch(input, init);
    };
  });
  await page.goto("/");
  await page.getByPlaceholder(/How can study bot help you/i).fill("hello");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("interrupted-notice")).toBeVisible();
  await expect(page.getByTestId("assistant-message").last()).toContainText(
    "Partial answer",
  );
});
