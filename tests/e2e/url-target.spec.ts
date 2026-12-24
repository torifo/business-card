import { readdirSync } from "node:fs";
import { test, expect } from "@playwright/test";
import config from "../../card-config.json" with { type: "json" };
import { first } from "./first-path";

// 印刷して配った QR は作り直せない。分類を組み替えても、置いてある画像の全部がどれかの Tag を開くこと
const printed = readdirSync(new URL("../../public/qr", import.meta.url)).flatMap(
  (file) => file.match(/^target-(.+)\.png$/)?.[1] ?? [],
);
const leaves: { id: string; aliases?: string[] }[] = config.hierarchy.flatMap((category) =>
  category.children.flatMap((subcategory) => subcategory.leaves),
);

test.describe("URL ?target= parameter", () => {
  test("?target=<leaf> flips to back, filters by it, and cleans the URL", async ({
    page,
  }) => {
    await page.goto(`/?target=${first.leaf}`);

    // 裏面が active = card に is-flipped が付く
    await expect(page.locator("#card")).toHaveClass(/is-flipped/);

    // FR-005: URL から ?target= が消えて / になる
    await expect(page).toHaveURL("/");

    // dropdown が leaf までの経路に設定される
    await expect(page.locator("#filter-category")).toHaveValue(first.category);
    await expect(page.locator("#filter-subcategory")).toHaveValue(first.subcategory);
    await expect(page.locator("#filter-tag")).toHaveValue(first.leaf);

    // そのタグの repo は表示、それ以外は .is-hidden になる
    const visibleCards = page.locator(".repo-card:not(.is-hidden)");
    const hiddenCards = page.locator(".repo-card.is-hidden");
    await expect(visibleCards).not.toHaveCount(0);
    await expect(hiddenCards).not.toHaveCount(0);
  });

  for (const tag of printed) {
    test(`the printed QR for "${tag}" opens its closest leaf`, async ({ page }) => {
      const leaf = leaves.find((l) => l.id === tag || l.aliases?.includes(tag));
      expect(leaf, `add "${tag}" to an aliases list in card-config.json`).toBeDefined();

      await page.goto(`/?target=${tag}`);
      await expect(page).toHaveURL("/");
      await expect(page.locator("#filter-tag")).toHaveValue(leaf!.id);
      await expect(page.locator(".repo-card:not(.is-hidden)")).not.toHaveCount(0);
      await expect(page.locator(".repo-card.is-hidden")).not.toHaveCount(0);
    });
  }

  test("?target=invalid falls back to All on the back face", async ({ page }) => {
    await page.goto("/?target=this-tag-does-not-exist");

    // 裏面表示 + URL クリーンアップは継続
    await expect(page.locator("#card")).toHaveClass(/is-flipped/);
    await expect(page).toHaveURL("/");

    // フィルタは適用されず全 repo が見える
    const hiddenCards = page.locator(".repo-card.is-hidden");
    await expect(hiddenCards).toHaveCount(0);
  });

  test("no ?target= keeps the front face active", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#card")).not.toHaveClass(/is-flipped/);
  });
});
