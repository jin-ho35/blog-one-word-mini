// 一日一語 ブログ用ミニ版
// 完全版と別の場所で動作し、Firebaseのデータを共有します。

const firebaseConfig = {
  apiKey: "AIzaSyDu-7ienNoIDNvyNa1xsLyiOE-pNiZs4ac",
  authDomain: "one-word-app-b26d7.firebaseapp.com",
  projectId: "one-word-app-b26d7",
  storageBucket: "one-word-app-b26d7.appspot.com",
  messagingSenderId: "941105888942",
  appId: "1:941105888942:web:26d855d68e6572d0ad773f"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

let allWords = [];
let miniTalks = [];
let currentWord = "";
let currentTalkEntry = null;

function getJapanDateKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

function dateSeed(dateKey) {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = ((hash << 5) - hash) + dateKey.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function pickForToday(items, dateKey, offset = 0) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const index = (dateSeed(dateKey) + offset) % items.length;
  return items[index];
}

async function loadData() {
  try {
    await firebase.auth().signInAnonymously();

    const [wordsSnap, miniSnap] = await Promise.all([
      db.collection("sentencesCombined").doc("all").get(),
      db.collection("miniTalks").doc("all").get()
    ]);

    allWords = wordsSnap.exists ? (wordsSnap.data().texts || []) : [];
    miniTalks = miniSnap.exists ? (miniSnap.data().talks || []) : [];

    const today = getJapanDateKey();
    currentWord = pickForToday(allWords, today, 0);
    currentTalkEntry = miniTalks.find(t => t.textKey === currentWord) || null;

    renderHome();
    document.getElementById("loading").hidden = true;
    document.getElementById("app").hidden = false;
  } catch (error) {
    console.error(error);
    document.getElementById("loading").innerHTML = `
      <div>
        <p>読み込みに失敗しました。</p>
        <p class="error-note">時間をおいて、もう一度お試しください。</p>
      </div>
    `;
  }
}

function shrinkHiragana(text) {
  if (!text) return "";
  return String(text)
    .replace(/([ぁ-んー]+)/g, '<span class="small-hira">$1</span>')
    .replace(/\n/g, "<br>");
}

function renderHome() {
  const wordBox = document.getElementById("wordBox");
  if (currentWord) {
    wordBox.innerHTML = shrinkHiragana(currentWord);
  } else {
    wordBox.textContent = "今日の言葉を取得できませんでした。";
  }

  document.getElementById("miniButton").hidden = !currentTalkEntry;
}

function showDetail(title, content) {
  const homeView = document.getElementById("homeView");
  const detailView = document.getElementById("detailView");
  homeView.classList.remove("active");
  detailView.classList.add("active");
  homeView.setAttribute("aria-hidden", "true");
  detailView.setAttribute("aria-hidden", "false");

  document.getElementById("detailTitle").textContent = title;
  const detailContent = document.getElementById("detailContent");
  if (content === null || content === undefined || content === "") {
    detailContent.textContent = "内容がありません。";
  } else {
    detailContent.innerHTML = String(content).replace(/\n/g, "<br>");
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openMiniTalk() {
  if (!currentTalkEntry) return;
  const content = currentTalkEntry.text || currentTalkEntry.talk || currentTalkEntry.content || "";
  showDetail("今日の言葉に添えて", content);
}

function goHome() {
  document.getElementById("detailView").classList.remove("active");
  document.getElementById("homeView").classList.add("active");
  document.getElementById("detailView").setAttribute("aria-hidden", "true");
  document.getElementById("homeView").setAttribute("aria-hidden", "false");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.getElementById("miniButton").addEventListener("click", openMiniTalk);
document.getElementById("backButton").addEventListener("click", goHome);

loadData();
