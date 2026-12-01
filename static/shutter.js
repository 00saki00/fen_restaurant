// シャッター演出
//  ・サイトを開いた最初の1回だけ「タイトル表示」（トップページ限定）
//  ・それ以外は、ページ遷移のたびに「閉じる → 移動 → 開く」
// シャッターの見た目と動きは style.css、ここでは「いつ開け閉めするか」だけを決める。
(() => {
  const shutter = document.getElementById("shutter");
  if (!shutter) return;

  // 「動きを減らす」設定のユーザーにはシャッターを出さない
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    shutter.hidden = true;
    return;
  }

  const CLOSE_MS = 700;       // 閉じきるまでの待ち時間（CSSの動きに合わせる）
  const TITLE_HOLD_MS = 1500; // タイトルを見せる時間
  let navigating = false;     // 二重クリック防止

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  // ブラウザが描画を1回終えるのを待つ（状態の切り替えを確実にアニメーションさせるため）
  const nextFrame = () =>
    new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  function setState(state) {
    shutter.classList.remove("is-open", "is-closed");
    shutter.classList.add(state);
  }

  function openShutter() {
    shutter.classList.add("is-animating");
    shutter.classList.remove("has-title", "show-title");
    setState("is-open");
  }

  async function closeShutter() {
    shutter.classList.add("is-animating");
    setState("is-closed");
    await wait(CLOSE_MS);
  }

  // sessionStorage：このタブを閉じるまで覚えておく入れ物（使えない環境でも落ちないよう try/catch）
  function titleAlreadyShown() {
    try { return sessionStorage.getItem("titleShown") === "1"; } catch { return false; }
  }
  function markTitleShown() {
    try { sessionStorage.setItem("titleShown", "1"); } catch { /* 何もしない */ }
  }

  async function playTitle() {
    markTitleShown();
    shutter.classList.add("has-title");
    setState("is-open");              // いったん開いた状態にして…
    await nextFrame();
    await closeShutter();             // …シャッターを降ろす
    shutter.classList.add("show-title");
    await wait(TITLE_HOLD_MS);        // タイトルを見せる
    openShutter();                    // 開く
  }

  async function init() {
    const isTop = location.pathname === "/";
    if (isTop && !titleAlreadyShown()) {
      await playTitle();
    } else {
      await nextFrame();
      openShutter();                  // 遷移先のページ：閉じた状態から開く
    }
  }

  // リンクをクリック：シャッターを閉じてから移動する
  document.addEventListener("click", async (e) => {
    if (navigating || e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const link = e.target.closest("a[href]");
    if (!link || link.target === "_blank" || link.hasAttribute("download")) return;

    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;                       // 外部サイトは対象外
    if (url.hash && url.pathname === location.pathname && url.search === location.search) return;

    e.preventDefault();
    navigating = true;
    await closeShutter();
    if (link.hasAttribute("data-back") && history.length > 1) {
      history.back();                 // 「もどる」リンクは履歴を戻る
    } else {
      location.href = url.href;
    }
  });

  // フォーム送信（検索ボタン）：同じく閉じてから送信する
  document.addEventListener("submit", async (e) => {
    if (navigating || e.defaultPrevented) return;
    e.preventDefault();
    navigating = true;
    await closeShutter();
    e.target.submit();                // submit() は submitイベントを発生させないので二重にならない
  });

  // ブラウザの「戻る」でキャッシュから復元されたとき、閉じたままにならないよう開ける
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      navigating = false;
      openShutter();
    }
  });

  init();
})();
