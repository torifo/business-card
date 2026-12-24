import { test, expect } from "@playwright/test";

test.describe("Language toggle", () => {
  test("switches visible labels, accessible names and the All option, and back", async ({ page }) => {
    await page.goto("/");
    const firstOption = page.locator("#filter-category option").first();
    await expect(firstOption).toHaveText("すべて");

    await page.getByRole("button", { name: "英語に切り替え" }).click();
    await expect(page.getByRole("tab", { name: "Back" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Fullscreen" })).toBeVisible();
    await expect(firstOption).toHaveText("All");

    await page.getByRole("button", { name: "Switch to Japanese" }).click();
    await expect(page.getByRole("tab", { name: "裏面" })).toBeVisible();
    await expect(page.getByRole("button", { name: "全画面で見る" })).toBeVisible();
    await expect(firstOption).toHaveText("すべて");
  });
});
