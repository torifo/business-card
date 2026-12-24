import { test, expect, type Page } from "@playwright/test";
import { first } from "./first-path";

/**
 * 本物のタッチと同じ順 (touchStart → touchMove … → touchEnd) で指を動かす。
 * 慣性で余分に回ると止まる面が決まらないので、少し止めてから離す。
 */
async function swipe(page: Page, x: number, y: number, dx: number, dy: number) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: { x: number; y: number }[]) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  await send("touchStart", [{ x, y }]);
  for (let i = 1; i <= 10; i++) {
    await send("touchMove", [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }]);
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(150);
  await send("touchEnd", []);
}

test.describe("Tab flip and dropdown filter", () => {
  test("clicking Back flips the card and swaps inert state", async ({ page }) => {
    await page.goto("/");

    const backTab = page.getByRole("tab", { name: "裏面" });
    await backTab.click();

    // フリップ反映を待つ (transition 600ms)
    await expect(page.locator("#card")).toHaveClass(/is-flipped/);
    await expect(backTab).toHaveAttribute("aria-selected", "true");

    // 表面が inert に、裏面から inert が外れる
    await expect(page.locator("#card-face-front")).toHaveAttribute("inert", "");
    await expect(page.locator("#card-face-back")).not.toHaveAttribute("inert", "");
  });

  test("clicking Front flips back and restores inert state", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "裏面" }).click();
    await expect(page.locator("#card")).toHaveClass(/is-flipped/);

    await page.getByRole("tab", { name: "表面" }).click();
    await expect(page.locator("#card")).not.toHaveClass(/is-flipped/);
    await expect(page.locator("#card-face-back")).toHaveAttribute("inert", "");
    await expect(page.locator("#card-face-front")).not.toHaveAttribute("inert", "");
  });

  test("arrow keys flip the card and move focus to the other tab", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "表面" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#card")).toHaveClass(/is-flipped/);
    await expect(page.getByRole("tab", { name: "裏面" })).toBeFocused();
  });

  test("dropdown cascade populates subcategory then tag and filters cards", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "裏面" }).click();
    const hiddenCards = page.locator(".repo-card.is-hidden");
    await expect(hiddenCards).toHaveCount(0);

    // Category を選択 → subcategory が enabled になり、この時点で一覧も絞られる
    await page.locator("#filter-category").selectOption(first.category);
    await expect(page.locator("#filter-subcategory")).toBeEnabled();
    await expect(hiddenCards).not.toHaveCount(0);
    await expect(page.locator(".repo-card:not(.is-hidden)")).not.toHaveCount(0);

    // Subcategory を選択 → tag が enabled になる
    await page.locator("#filter-subcategory").selectOption(first.subcategory);
    await expect(page.locator("#filter-tag")).toBeEnabled();

    // Tag に leaf が含まれている
    await expect(page.locator(`#filter-tag option[value='${first.leaf}']`)).toHaveCount(1);

    // Tag を選択 → そのタグの repo だけが残る
    await page.locator("#filter-tag").selectOption(first.leaf);
    await expect(hiddenCards).not.toHaveCount(0);
    const tags = await page
      .locator(".repo-card:not(.is-hidden)")
      .evaluateAll((cards) => cards.map((c) => (c as HTMLElement).dataset.tags!.split(",")));
    expect(tags.every((t) => t.includes(first.leaf))).toBe(true);
  });

  test("double-tapping the card body toggles the flip", async ({ page }) => {
    await page.goto("/");
    const card = page.locator("#card");
    await expect(card).not.toHaveClass(/is-flipped/);

    // 2 連続タップで裏面へ。Pixel 7 emulation はタッチなので touchscreen を直接使う
    const avatarBox = await page.locator("#card-face-front .card-front__avatar").boundingBox();
    if (!avatarBox) throw new Error("avatar not measurable");
    const ax = avatarBox.x + avatarBox.width / 2;
    const ay = avatarBox.y + avatarBox.height / 2;
    await page.touchscreen.tap(ax, ay);
    await page.waitForTimeout(120);
    await page.touchscreen.tap(ax, ay);
    await expect(card).toHaveClass(/is-flipped/);

    // 戻りも同様に 2 連続タップ (選択欄とリンクを避けて、作品名の上)
    await page.waitForTimeout(700);
    const nameBox = await page.locator(".repo-card__name").first().boundingBox();
    if (!nameBox) throw new Error("back not measurable");
    const bx = nameBox.x + 20;
    const by = nameBox.y + nameBox.height / 2;
    await page.touchscreen.tap(bx, by);
    await page.waitForTimeout(120);
    await page.touchscreen.tap(bx, by);
    await expect(card).not.toHaveClass(/is-flipped/);
  });

  test("after opening the back via the tab, a vertical swipe scrolls the list and a horizontal one flips", async ({
    page,
  }) => {
    await page.goto("/");
    const card = page.locator("#card");
    await page.getByRole("tab", { name: "裏面" }).click();
    await page.waitForTimeout(700);

    const box = await page.locator("#card-face-back").boundingBox();
    if (!box) throw new Error("back not measurable");
    const x = box.x + box.width / 2;
    const y = box.y + box.height - 40;

    await swipe(page, x, y, 0, -200);
    await expect.poll(() => page.locator(".card-back").evaluate((el) => el.scrollTop)).toBeGreaterThan(50);
    await expect(card).toHaveClass(/is-flipped/);

    // リンクの上から始めた指は裏返しに使わないので、作品カードの外側の余白から払う
    await swipe(page, box.x + 6, y, 260, 0);
    await expect(card).not.toHaveClass(/is-flipped/);
  });

  test("setting Category back to All clears the filter", async ({ page }) => {
    await page.goto(`/?target=${first.leaf}`);
    await expect(page.locator(".repo-card.is-hidden")).not.toHaveCount(0);

    await page.locator("#filter-category").selectOption("");
    await expect(page.locator(".repo-card.is-hidden")).toHaveCount(0);
  });
});
