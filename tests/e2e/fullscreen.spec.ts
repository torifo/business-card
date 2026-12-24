import { test, expect } from "@playwright/test";

test.describe("Fullscreen card", () => {
  test("falls back to a CSS-only fullscreen when the browser refuses", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => {
      document.querySelector(".card-stage")!.requestFullscreen = () =>
        Promise.reject(new TypeError("denied"));
    });
    const stage = page.locator(".card-stage");
    const button = page.getByRole("button", { name: "全画面で見る" });

    await button.click();
    await expect(stage).toHaveClass(/is-fullscreen/);
    await expect(button).toHaveAttribute("aria-pressed", "true");

    // タブを隠している全画面のあいだも、矢印キーで裏返せる
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#card")).toHaveClass(/is-flipped/);

    await button.click();
    await expect(stage).not.toHaveClass(/is-fullscreen/);
    await expect(button).toHaveAttribute("aria-pressed", "false");
  });
});
