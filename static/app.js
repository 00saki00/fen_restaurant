// 「現在地を取得する」ボタンの処理
const locateBtn = document.getElementById("locate-btn");
const submitBtn = document.getElementById("submit-btn");
const statusEl = document.getElementById("status");
const latInput = document.getElementById("lat");
const lngInput = document.getElementById("lng");

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("is-error", isError);
}

locateBtn.addEventListener("click", () => {
  if (!("geolocation" in navigator)) {
    setStatus("このブラウザは位置情報に対応していなようです(T^T)", true);
    return;
  }
  locateBtn.disabled = true;
  setStatus("現在地の取得中...ε=ε=┏( >_<)┛");

  navigator.geolocation.getCurrentPosition(
    // 成功したとき
    (pos) => {
      latInput.value = pos.coords.latitude;
      lngInput.value = pos.coords.longitude;
      submitBtn.disabled = false;
      locateBtn.disabled = false;
      locateBtn.textContent = "📍 もう一度取得する";
      setStatus("現在地の取得完了 \\( ˙꒳​˙ \\三/ ˙꒳​˙)/ﾜｰｲ");
    },
    // 失敗したとき
    (err) => {
      const messages = {
        1: "位置情報の利用が許可されていません。ブラウザの設定を確認してください┏○",
        2: "現在地を特定できませんでした(/. _.\\)",
        3: "時間内に取得できませんでした。もう一度お試しください .ˬ.)",
      };
      locateBtn.disabled = false;
      setStatus(messages[err.code] || "現在地を取得できませんでした(/. _.\\)", true);
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  );
});
