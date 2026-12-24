/**
 * 全画面名刺モードの切替。
 *
 * - Fullscreen API 対応ブラウザでは card-stage を requestFullscreen で
 *   ブラウザ chrome ごと隠した本物の全画面にする
 * - 非対応 (iPhone の Safari 等) や、ブラウザに断られたときは .is-fullscreen
 *   クラスを付けて、CSS のみで viewport いっぱいの "見た目だけ全画面" にする
 * - ESC キーで解除されたときも含めて、今の状態をボタンの aria-pressed に写す
 */
const button = document.querySelector<HTMLButtonElement>(
  "[data-fullscreen-toggle]",
);
const stage = document.querySelector<HTMLElement>(".card-stage");

if (button && stage) {
  const syncButton = () => {
    const on =
      document.fullscreenElement === stage ||
      stage.classList.contains("is-fullscreen");
    button.setAttribute("aria-pressed", String(on));
  };

  button.addEventListener("click", async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (stage.classList.contains("is-fullscreen")) {
      stage.classList.remove("is-fullscreen");
    } else {
      try {
        await stage.requestFullscreen();
      } catch {
        stage.classList.add("is-fullscreen");
      }
    }
    syncButton();
  });

  document.addEventListener("fullscreenchange", syncButton);
}
