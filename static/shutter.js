// タイトル演出（トップページを、このタブで最初に開いたときの1回だけ）
//   シャッターが降りる → 「もぐさーち」を見せる → シャッターが開く
// ページ遷移では使わない。見た目と動きは style.css、ここでは「いつ動かすか」だけを決める。
(() => {
  const shutter = document.getElementById("shutter");
  if (!shutter) return;

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  // 描画を1回待つ。裏のタブでは描画が止まるので、100msたったら先へ進む。
  const nextFrame = () =>
    Promise.race([
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      wait(100),
    ]);

  // sessionStorage：このタブを閉じるまで覚えておく入れ物（使えない環境でも落ちないよう try/catch）
  function titleAlreadyShown() {
    try { return sessionStorage.getItem("titleShown") === "1"; } catch { return false; }
  }
  function markTitleShown() {
    try { sessionStorage.setItem("titleShown", "1"); } catch { /* 何もしない */ }
  }

  function setState(state) {
    shutter.classList.remove("is-open", "is-closed");
    shutter.classList.add(state);
  }

  async function playTitle() {
    markTitleShown();
    shutter.classList.add("has-title");
    setState("is-open");                       // いったん開いた状態にして…
    await nextFrame();
    shutter.classList.add("is-animating");
    setState("is-closed");                     // …シャッターを降ろす
    await wait(700);
    shutter.classList.add("show-title");       // タイトルを見せる
    await wait(1500);
    shutter.classList.remove("has-title", "show-title");
    setState("is-open");                       // 開く
    await wait(1000);
    shutter.hidden = true;                     // 役目を終えたら取り除く
  }

  // 「動きを減らす」設定の人、すでに見たタブでは出さない
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || titleAlreadyShown()) {
    shutter.hidden = true;
    return;
  }
  // 何かのエラーで止まっても、シャッターが閉じたままにならないようにする
  playTitle().catch(() => { shutter.hidden = true; });
})();