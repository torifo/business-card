/**
 * 言語切替: ja ↔ en で <html lang> 属性を書き換える。
 *
 * - 見える文字は各コンポーネント内で .i18n-ja / .i18n-en の二段スパンに分割
 *   されており、表示切替は global.css の `html[lang="..."]` セレクタで完結する
 * - スパンを置けない所だけ、このスクリプトが言語に合わせて書き換える:
 *   - 読み上げ名: 英語を data-label-en に持つ要素の aria-label
 *   - 絞り込みの先頭の選択肢 (allLabel)
 * - 初期値は <html lang="ja"> (Layout.astro で設定)
 * - リロードで永続化はしない (テーマと同じ非永続ポリシー)
 */
const html = document.documentElement;
const labelled = document.querySelectorAll<HTMLElement>("[data-label-en]");

if (!html.lang) html.lang = "ja";
for (const el of labelled) el.dataset.labelJa = el.getAttribute("aria-label") ?? "";

/** 絞り込みの先頭の選択肢 (絞り込まない) の表示名 */
export function allLabel(): string {
  return html.lang === "en" ? "All" : "すべて";
}

function syncLabels(): void {
  for (const el of labelled) {
    const { labelEn = "", labelJa = "" } = el.dataset;
    el.setAttribute("aria-label", html.lang === "en" ? labelEn : labelJa);
  }
  for (const opt of document.querySelectorAll('option[value=""]')) {
    opt.textContent = allLabel();
  }
}

for (const toggle of document.querySelectorAll("[data-lang-toggle]")) {
  toggle.addEventListener("click", () => {
    html.lang = html.lang === "en" ? "ja" : "en";
    syncLabels();
  });
}
