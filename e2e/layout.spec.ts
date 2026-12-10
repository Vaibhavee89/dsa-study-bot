import { test, expect, type Page } from "@playwright/test";

test.use({ viewport: { width: 375, height: 700 } });

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe("Phone-width layout", () => {
  for (const path of ["/", "/dashboard", "/settings"]) {
    test(`${path} does not scroll sideways`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      await expectNoHorizontalScroll(page);
    });
  }

  test("study sidebar tabs fit on a phone", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open study tools" }).click();
    for (const name of ["Progress", "Study", "Visualize", "Chats"]) {
      await page.getByRole("tab", { name }).click();
      await expectNoHorizontalScroll(page);
    }
  });
});
