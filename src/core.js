// 화면 공통 도구. 다른 스크립트(app.js, extras.js)보다 먼저 읽힌다.

const $ = (id) => document.getElementById(id);

// 화면의 상태
const S = {
  todos: [],            // 지금 할 일 목록(캘린더에서도 쓴다)
  categories: [],       // 분류 목록 [{name, color}]
  filter: null,         // 분류 필터. null이면 전체
  search: "",           // 검색어(소문자). 있으면 날짜 대신 검색 결과를 보인다
  career: { companies: [], applications: [], stages: [] },   // 취업 데이터
  showPast: false,      // 취업 탭에서 마감 지난 기업도 보일지
  selectedDay: null,    // 캘린더에서 고른 날짜(YYYY-MM-DD)
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, onclick, className) {
  const b = el("button", className || "", label);
  b.type = "button";
  if (onclick) b.onclick = onclick;
  return b;
}

// 화면 아래에 잠깐 떴다 사라지는 안내
function toast(message, isError) {
  let box = $("toast");
  if (!box) { box = el("div", ""); box.id = "toast"; document.body.append(box); }
  box.textContent = message;
  box.className = "show" + (isError ? " error" : "");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { box.className = ""; }, 3200);
}

const showError = (e) => toast((e && e.message) || String(e), true);

// ---- 새로고침해도 보던 화면 유지 ----
// 지금 보는 탭과 하위 탭을 주소 뒤의 #(예: #career/stats)에 적어 두고, 다시 열 때 그 화면을 연다.
// 서버가 필요 없어서 S3 정적 사이트에서도 된다. 시작할 때 읽을 값은 다른 코드가 덮어쓰기 전에 여기서 먼저 붙잡아 둔다.
const INITIAL_HASH = location.hash;
const VALID_VIEWS = {
  tabs: ["home", "todos", "career", "english", "settings"],
  career: ["sort", "liked", "checklist", "stats", "resume"],
  english: ["deck", "expr", "quiz", "coach"],
};
let viewReady = false;   // 처음 화면을 연 뒤에 true. 그 전의 화면 전환은 주소에 적지 않는다

function saveView() {
  if (!viewReady) return;
  const tab = document.querySelector(".tab.active");
  if (!tab) return;
  let hash = "#" + tab.dataset.tab;
  const sub = tab.dataset.tab === "career" ? document.querySelector(".subtab.active")
    : tab.dataset.tab === "english" ? document.querySelector(".en-subtab.active") : null;
  if (sub) hash += "/" + (sub.dataset.subtab || sub.dataset.ensub);
  if (location.hash === hash) return;
  // location.replace는 기록을 쌓지 않고, 파일로 직접 연 화면(file://)에서도 막히지 않는다.
  try { location.replace(hash); } catch (e) { /* 주소를 못 바꾸는 환경이면 건너뛴다 */ }
}
