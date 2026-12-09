import { test, expect, type Page } from "@playwright/test";

async function mockReplies(page: Page, replies: string[]) {
  let i = 0;
  await page.route("**/api/chat", (route) =>
    route.fulfill({
      contentType: "text/plain",
      body: replies[Math.min(i++, replies.length - 1)],
    }),
  );
}

async function ask(page: Page, text: string) {
  await page.locator("#chat-input").fill(text);
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("assistant-message").last()).not.toContainText(
    "Hello! I'm your DSA Study Bot",
  );
}

async function openChats(page: Page) {
  await page.getByRole("button", { name: "Open study tools" }).click();
  await page.getByRole("tab", { name: "Chats" }).click();
}

test.describe("Chat history", () => {
  test("a conversation is restored after a reload", async ({ page }) => {
    await mockReplies(page, ["Use a hash map."]);
    await page.goto("/");
    await ask(page, "How do I solve two sum?");
    await expect(page.getByTestId("assistant-message").last()).toContainText(
      "Use a hash map.",
    );

    await page.reload();
    await expect(page.getByTestId("user-message")).toContainText(
      "How do I solve two sum?",
    );
    await expect(page.getByTestId("assistant-message").last()).toContainText(
      "Use a hash map.",
    );
    // The welcome cards stay hidden because a conversation is open.
    await expect(page.getByLabel("Example questions")).toBeHidden();
  });

  test("starting a new session keeps the old chat in the history", async ({
    page,
  }) => {
    await mockReplies(page, ["Answer one.", "Answer two."]);
    await page.goto("/");
    await ask(page, "First question");
    await expect(page.getByTestId("assistant-message").last()).toContainText(
      "Answer one.",
    );

    await page.getByRole("button", { name: "Start new study session" }).click();
    await expect(page.getByTestId("user-message")).toHaveCount(0);
    await ask(page, "Second question");
    await expect(page.getByTestId("assistant-message").last()).toContainText(
      "Answer two.",
    );

    await openChats(page);
    const list = page.getByRole("list", { name: "Saved chats" });
    await expect(list.getByRole("listitem")).toHaveCount(2);
    // Newest first, and the open one is marked.
    await expect(list.getByRole("listitem").first()).toContainText(
      "Second question",
    );
    await expect(
      list.getByRole("button", { name: /^Second question/ }),
    ).toHaveAttribute("aria-current", "true");

    // Open the older chat.
    await list.getByRole("button", { name: /^First question/ }).click();
    await expect(page.getByTestId("user-message")).toContainText(
      "First question",
    );
    await expect(page.getByTestId("assistant-message").last()).toContainText(
      "Answer one.",
    );
    // Just opening it does not reorder the list.
    await openChats(page);
    await expect(
      page
        .getByRole("list", { name: "Saved chats" })
        .getByRole("listitem")
        .first(),
    ).toContainText("Second question");
  });

  test("deleting the open chat returns to a fresh conversation", async ({
    page,
  }) => {
    await mockReplies(page, ["Reply."]);
    await page.goto("/");
    await ask(page, "Delete me");
    await openChats(page);
    await page.getByRole("button", { name: "Delete chat: Delete me" }).click();

    await expect(page.getByTestId("user-message")).toHaveCount(0);
    await expect(
      page.getByText(/Your conversations are saved here/),
    ).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("user-message")).toHaveCount(0);
  });

  test("New chat from the history tab starts fresh", async ({ page }) => {
    await mockReplies(page, ["Reply."]);
    await page.goto("/");
    await ask(page, "Some question");
    await openChats(page);
    await page.getByRole("button", { name: "New chat" }).click();
    await expect(page.getByTestId("user-message")).toHaveCount(0);
    await expect(page.getByLabel("Example questions")).toBeVisible();
  });

  test("Settings can delete all saved chats", async ({ page }) => {
    await mockReplies(page, ["Reply."]);
    await page.goto("/");
    await ask(page, "Keep or delete");

    await page.goto("/settings");
    await page.getByRole("button", { name: "Delete chats" }).click();
    await page.getByRole("button", { name: "Keep chats" }).click();
    expect(
      await page.evaluate(() => localStorage.getItem("dsa-study-bot-chats")),
    ).not.toBeNull();

    await page.getByRole("button", { name: "Delete chats" }).click();
    await page.getByRole("button", { name: "Yes, delete chats" }).click();
    await expect(page.getByText("Saved chats deleted.")).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem("dsa-study-bot-chats")),
    ).toBeNull();

    await page.goto("/");
    await expect(page.getByTestId("user-message")).toHaveCount(0);
  });
});

test("the four sidebar tabs fit without clipping their labels", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open study tools" }).click();
  const tabs = page.getByRole("tab");
  await expect(tabs).toHaveCount(4);
  const clipped = await tabs.evaluateAll((els) =>
    els
      .filter((el) => el.scrollWidth > el.clientWidth)
      .map((el) => el.textContent),
  );
  expect(clipped).toEqual([]);
});
