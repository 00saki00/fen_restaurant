// 「現在地を取得する」ボタンの処理
const locateBtn = document.getElementById("locate-btn");
const submitBtn = document.getElementById("submit-btn");
const statusEl = document.getElementById("status");
const latInput = document.getElementById("lat");
const lngInput = document.getElementById("lng");

// 取得した現在地は sessionStorage（このタブを閉じるまで残る入れ物）に保存する。
// 検索結果から戻ってきても、取得し直さなくてよいようにするため。
const STORAGE_KEY = "gourmet:location";
const MAX_AGE_MS = 30 * 60 * 1000; // 30分たったら古い位置とみなして、取り直してもらう

function saveLocation(lat, lng) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ lat, lng, savedAt: Date.now() }));
  } catch { /* 保存できない環境でも動くように、何もしない */ }
}

function loadLocation() {
  try {
    const data = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    if (data && Number.isFinite(data.lat) && Number.isFinite(data.lng)
        && Date.now() - data.savedAt < MAX_AGE_MS) {
      return data;
    }
  } catch { /* 壊れたデータは無視 */ }
  return null;
}

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("is-error", isError);
}

// 位置をフォームにセットして、「さがす」ボタンを押せるようにする
function applyLocation(lat, lng, message) {
  latInput.value = lat;
  lngInput.value = lng;
  submitBtn.disabled = false;
  locateBtn.disabled = false;
  locateBtn.textContent = "📍 もう一度取得する";
  setStatus(message);
}

locateBtn.addEventListener("click", () => {
  if (!("geolocation" in navigator)) {
    setStatus("このブラウザは位置情報に対応していません", true);
    return;
  }
  locateBtn.disabled = true;
  setStatus("現在地の取得中………ﾍ(*¨)ﾉ");

  navigator.geolocation.getCurrentPosition(
    // 成功したとき
    (pos) => {
      const { latitude, longitude } = pos.coords;
      saveLocation(latitude, longitude);
      applyLocation(latitude, longitude, "現在地の取得完了\\( ˙꒳​˙ \\三/ ˙꒳​˙)/");
    },
    // 失敗したとき
    (err) => {
      const messages = {
        1: "位置情報の利用が許可されていません。ブラウザの設定を確認してください(´··`)",
        2: "現在地を特定できませんでした(´··`)",
        3: "時間内に取得できませんでした。もう一度お試しください(´··`)",
      };
      locateBtn.disabled = false;
      setStatus(messages[err.code] || "現在地を取得できませんでした(´··`)", true);
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  );
});

// ページを開いたとき：保存済みの現在地があれば、そのまま使う
const saved = loadLocation();
if (saved) {
  applyLocation(saved.lat, saved.lng, "現在地は取得済みですᐛ)b");
}