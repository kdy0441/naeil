// 취업 준비 올인원을 위한 기능과 시작 코드.
// 탭 전환, 홈의 지원 현황, 지원 통계, 지원서 체크리스트, 표현 퀴즈, 데이터 내보내기·가져오기.
// 모두 이미 읽어 둔 S.career·S.todos와 localStorage만 쓴다(서버 없음).

// ---- 탭 전환 ----

const PAGE_TITLE = {
  home: "대시보드", todos: "할 일", career: "취업", english: "면접 영어", settings: "내 데이터",
};

function showTab(name) {
  for (const tab of document.querySelectorAll(".tab")) tab.classList.toggle("active", tab.dataset.tab === name);
  for (const page of document.querySelectorAll(".tab-page")) page.hidden = page.dataset.page !== name;
  const title = $("page-title");
  if (title) title.textContent = PAGE_TITLE[name] || "";
  if (name === "home") renderHome();
  if (name === "todos") { renderCalendar(); loadCareer().catch(() => {}); }
  if (name === "career") loadCareer().catch(showError);
  if (name === "english") { renderDeck(); renderExprFilter(); loadExpressions(); }
  if (name === "settings") renderAiSettings();
  saveView();
}
for (const tab of document.querySelectorAll(".tab")) tab.onclick = () => showTab(tab.dataset.tab);
for (const go of document.querySelectorAll("[data-goto]")) {
  go.onclick = () => {
    showTab(go.dataset.goto);
    if (go.dataset.sub) showSubtab(go.dataset.sub);   // 취업 탭 안의 하위 탭까지 연다
  };
}
$("cal-prev").onclick = () => moveMonth(-1);
$("cal-next").onclick = () => moveMonth(1);

// 면접 영어 탭 안의 하위 탭(표현 / 퀴즈)
function showEnSubtab(name) {
  for (const t of document.querySelectorAll(".en-subtab")) t.classList.toggle("active", t.dataset.ensub === name);
  for (const p of document.querySelectorAll(".en-subpage")) p.hidden = p.dataset.ensubpage !== name;
  if (name === "deck") renderDeck();
  if (name === "expr") { renderExprFilter(); loadExpressions(); }
  if (name === "quiz") startQuizMenu();
  if (name === "coach") renderCoach();
  saveView();
}
for (const t of document.querySelectorAll(".en-subtab")) t.onclick = () => showEnSubtab(t.dataset.ensub);

// ---- 지원 단계 세기 ----

// 단계별 개수. 지워진 기업의 지원은 세지 않는다.
function stageCounts() {
  const ids = new Set((S.career.companies || []).map((c) => c.id));
  const counts = {};
  for (const s of S.career.stages || []) counts[s] = 0;
  for (const a of S.career.applications || []) {
    if (ids.has(a.company_id) && a.stage in counts) counts[a.stage] += 1;
  }
  return counts;
}

// 막대 한 줄: 이름 · 막대 · 개수
function barRow(label, value, max, tone) {
  const row = el("div", "bar-row");
  row.append(el("span", "bar-label", label));
  const track = el("div", "bar-track");
  const fill = el("div", "bar-fill" + (tone ? " " + tone : ""));
  fill.style.width = max > 0 ? Math.round((value / max) * 100) + "%" : "0%";
  track.append(fill);
  row.append(track, el("span", "bar-count", String(value)));
  return row;
}

function renderFunnelInto(box) {
  const counts = stageCounts();
  const max = Math.max(1, ...Object.values(counts));
  for (const s of S.career.stages || []) box.append(barRow(s, counts[s] || 0, max, s === "불합격" ? "muted" : ""));
}

// 홈: 지원 현황 막대와 처음 방문 안내
function renderHomeExtras() {
  const funnel = $("home-funnel");
  if (funnel) {
    funnel.innerHTML = "";
    if (!(S.career.companies || []).length) funnel.append(el("p", "home-empty", "등록된 공고가 없습니다."));
    else renderFunnelInto(funnel);
  }
  const welcome = $("home-welcome");
  if (welcome) welcome.hidden = !Store.isEmpty();
}

// ---- 지원 통계 ----

function renderStats() {
  const box = $("stats-box");
  if (!box) return;
  box.innerHTML = "";
  const companies = S.career.companies || [];
  if (!companies.length) {
    box.append(el("p", "muted small", "등록된 공고가 없습니다. '공고 정리'에서 공고를 등록하면 통계가 자동으로 채워집니다."));
    return;
  }
  const counts = stageCounts();
  const applied = Object.entries(counts).filter(([s]) => s !== "관심").reduce((n, [, v]) => n + v, 0);
  const passedDocs = (counts["서류합격"] || 0) + (counts["면접"] || 0) + (counts["최종합격"] || 0);
  const interviews = (counts["면접"] || 0) + (counts["최종합격"] || 0);
  const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) + "%" : "-");

  const todos = S.todos || [];
  const finished = todos.filter((t) => t.status === "완료").length;
  const active = todos.filter((t) => t.status !== "취소").length;

  const cards = el("div", "summary stats-cards");
  const card = (label, value) => {
    const c = el("div", "sum-card");
    c.append(el("div", "sum-value", String(value)), el("div", "sum-label", label));
    return c;
  };
  cards.append(
    card("등록 공고", companies.length),
    card("관심 공고", companies.filter((c) => c.liked).length),
    card("지원한 공고", applied),
    card("서류 통과율", pct(passedDocs, applied)),
    card("면접 진행", interviews),
    card("최종 합격", counts["최종합격"] || 0),
    card("할 일 완료율", pct(finished, active)),
  );
  box.append(cards);

  const funnel = el("div", "stats-block");
  funnel.append(el("h3", "", "단계별 공고 수"));
  renderFunnelInto(funnel);
  funnel.append(el("p", "muted small", "서류 통과율 = (서류합격·면접·최종합격) ÷ 지원한 공고. 불합격은 어느 단계에서 탈락했는지 기록하지 않아 지원한 수에만 들어갑니다."));
  box.append(funnel);

  const td = today();
  const soon = companies
    .filter((c) => c.deadline && c.deadline >= td && c.deadline <= addDays(td, 7))
    .sort(byDeadline);
  const urgent = el("div", "stats-block");
  urgent.append(el("h3", "", "7일 안에 마감"));
  if (!soon.length) urgent.append(el("p", "home-empty", "7일 안에 마감되는 공고가 없습니다."));
  for (const c of soon) urgent.append(homeItem({
    color: "var(--accent)", title: c.name, sub: [c.industry, c.deadline].filter(Boolean).join("  ·  "),
    right: jobDday(c.deadline),
  }));
  box.append(urgent);
}

// ---- 지원서 체크리스트 ----

const DEFAULT_CHECK = ["이력서 최신화", "자소서 작성", "포트폴리오 준비", "인적성·코딩테스트 준비", "면접 예상 질문 정리", "지원서 제출"];
const defaultChecklist = () => DEFAULT_CHECK.map((text) => ({ text, done: false }));
let checkFocus = null;   // 다시 그린 뒤 입력칸 포커스를 돌려줄 기업 번호

function renderChecklists() {
  const box = $("checklist-box");
  if (!box) return;
  box.innerHTML = "";
  const companies = (S.career.companies || []).slice().sort(byDeadline);
  if (!companies.length) {
    box.append(el("p", "muted small", "등록된 공고가 없습니다. '공고 정리'에서 공고를 등록하면 여기에 체크리스트가 생깁니다."));
    return;
  }
  const lists = Store.getChecklists();
  const save = (c, items) => {
    const all = Store.getChecklists();
    all[c.id] = items;
    Store.setChecklists(all);
    renderChecklists();
  };
  for (const c of companies) {
    const items = lists[c.id] || defaultChecklist();
    const done = items.filter((i) => i.done).length;
    const card = el("div", "check-card");

    const head = el("div", "check-head");
    const name = el("b", "", c.name);
    head.append(name);
    if (c.deadline) head.append(el("span", "job-dday", jobDday(c.deadline)));
    head.append(el("span", "check-count", `${done} / ${items.length}`));
    card.append(head);

    const track = el("div", "bar-track");
    const fill = el("div", "bar-fill" + (items.length && done === items.length ? " ok" : ""));
    fill.style.width = items.length ? Math.round((done / items.length) * 100) + "%" : "0%";
    track.append(fill);
    card.append(track);

    items.forEach((item, index) => {
      const row = el("label", "check-item" + (item.done ? " done" : ""));
      const cb = el("input");
      cb.type = "checkbox";
      cb.checked = item.done;
      cb.onchange = () => { items[index].done = cb.checked; save(c, items); };
      const del = button("삭제", () => { items.splice(index, 1); save(c, items); }, "link");
      row.append(cb, el("span", "check-text", item.text), del);
      card.append(row);
    });

    const form = el("form", "check-add");
    const input = el("input");
    input.type = "text";
    input.placeholder = "＋ 준비물 추가";
    input.dataset.company = c.id;
    form.append(input, button("추가", null, "ghost"));
    form.lastChild.type = "submit";
    form.onsubmit = (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      items.push({ text, done: false });
      checkFocus = c.id;
      save(c, items);
    };
    card.append(form);
    box.append(card);
  }
  if (checkFocus !== null) {
    const input = box.querySelector(`input[data-company="${checkFocus}"]`);
    if (input) input.focus();
    checkFocus = null;
  }
}

// ---- 표현 퀴즈 ----
// 저장한 표현으로 카드를 낸다. 틀린 횟수가 많고 오래 안 본 표현이 먼저 나온다.

const QUIZ_SIZE = 10;
const quiz = { queue: [], index: 0, revealed: false, ok: 0, ng: 0 };

function speak(text) {
  if (!("speechSynthesis" in window)) { toast("이 브라우저는 발음 듣기를 지원하지 않습니다.", true); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  window.speechSynthesis.speak(u);
}

// 출제 범위: "mine"(내가 저장한 표현), "deck"(단어장 전체) 또는 단어장 분류 번호
let quizSource = "mine";

// 단어장 항목을 퀴즈 카드 모양으로 바꾼다. 틀린 횟수·마지막 퀴즈 날짜는 브라우저에 저장된 기록을 쓴다.
function deckQuizItems(scope) {
  const stats = Store.getDeck();
  return deckAll().filter((d) => scope === "deck" || d.cat === scope).map((d) => ({
    id: "d:" + d.id, term: d.term, meaning: d.meaning, example: d.example, situation: "",
    wrong_count: stats.wrong[d.id] || 0, last_reviewed: stats.last[d.id] || "", deck: true, deckId: d.id,
  }));
}

async function startQuizMenu() {
  const box = $("quiz-box");
  if (!box) return;
  box.innerHTML = "";
  let items = [];
  try {
    items = quizSource === "mine" ? (await api("GET", "/api/expressions")).expressions || [] : deckQuizItems(quizSource);
  } catch (e) { showError(e); return; }

  const menu = el("div", "quiz-card");
  const select = el("select");
  const addOption = (value, label) => { const o = el("option", "", label); o.value = value; select.append(o); };
  addOption("mine", "내가 저장한 표현");
  addOption("deck", "단어장 전체");
  for (const c of DECK_CATEGORIES) addOption(c.id, "단어장 · " + c.label);
  select.value = quizSource;
  select.onchange = () => { quizSource = select.value; startQuizMenu(); };
  menu.append(el("div", "muted small", "출제 범위"), select);

  if (!items.length) {
    menu.append(el("p", "muted small", "퀴즈로 풀 표현이 없습니다. 단어장에서 '내 표현에 담기'를 누르거나 My Expressions에서 직접 추가해 보세요."));
    box.append(menu);
    return;
  }
  const wrong = items.filter((e) => e.wrong_count > 0).length;
  menu.append(el("div", "quiz-prompt", `표현 ${items.length}개`));
  menu.append(el("p", "muted small", `한 번에 최대 ${QUIZ_SIZE}개를 풉니다. 틀렸던 표현이 ${wrong}개 있습니다.`));
  const actions = el("div", "quiz-actions");
  actions.append(button("퀴즈 시작", () => beginQuiz(items, false)));
  const again = button(`틀린 표현만 (${wrong})`, () => beginQuiz(items, true), "ghost");
  again.disabled = wrong === 0;
  actions.append(again);
  menu.append(actions);
  box.append(menu);
}

function beginQuiz(items, wrongOnly) {
  let pool = wrongOnly ? items.filter((e) => e.wrong_count > 0) : items.slice();
  // 틀린 횟수 많은 순 → 오래 안 본 순 → 무작위
  pool = pool.map((e) => ({ e, r: Math.random() })).sort((a, b) =>
    (b.e.wrong_count - a.e.wrong_count) ||
    (a.e.last_reviewed || "").localeCompare(b.e.last_reviewed || "") ||
    (a.r - b.r)).map((x) => x.e);
  quiz.queue = pool.slice(0, QUIZ_SIZE);
  quiz.index = 0; quiz.revealed = false; quiz.ok = 0; quiz.ng = 0;
  renderQuiz();
}

function renderQuiz() {
  const box = $("quiz-box");
  box.innerHTML = "";
  if (quiz.index >= quiz.queue.length) {
    const done = el("div", "quiz-card");
    done.append(el("div", "quiz-prompt", "끝났어요"));
    done.append(el("p", "", `알았어요 ${quiz.ok}개 · 몰랐어요 ${quiz.ng}개`));
    const actions = el("div", "quiz-actions");
    actions.append(button("다시 하기", () => startQuizMenu()));
    done.append(actions);
    box.append(done);
    return;
  }
  const e = quiz.queue[quiz.index];
  const card = el("div", "quiz-card");
  card.append(el("div", "quiz-progress muted small", `${quiz.index + 1} / ${quiz.queue.length}`));
  card.append(el("div", "quiz-prompt", e.meaning || e.situation || e.term));
  if (e.meaning && e.situation) card.append(el("div", "muted small", "상황: " + e.situation));
  if (!quiz.revealed) {
    card.append(el("p", "muted small", "영어 표현을 떠올려 보고 정답을 확인하세요."));
    const actions = el("div", "quiz-actions");
    actions.append(button("정답 보기", () => { quiz.revealed = true; renderQuiz(); }));
    card.append(actions);
  } else {
    const answer = el("div", "quiz-answer");
    answer.append(el("b", "", e.term));
    answer.append(button("🔊 듣기", () => speak(e.term), "ghost"));
    card.append(answer);
    if (e.example) card.append(el("div", "muted small", "예) " + e.example));
    const actions = el("div", "quiz-actions");
    const next = (correct) => {
      if (correct) quiz.ok += 1; else quiz.ng += 1;
      if (e.deck) Store.recordDeck(e.deckId, correct);
      else api("POST", `/api/expressions/${e.id}/review`, { correct }).catch(showError);
      quiz.index += 1; quiz.revealed = false;
      renderQuiz();
    };
    actions.append(button("알았어요", () => next(true)), button("몰랐어요", () => next(false), "ghost"));
    card.append(actions);
  }
  box.append(card);
}

// ---- 내 데이터: 내보내기·가져오기·샘플·삭제 ----

// 저장소가 바뀐 뒤 화면을 모두 새로 읽는다.
async function reloadAll() {
  await loadTodos();
  await loadCareer();
  await loadExpressions();
  refreshCoachKeyState();
  refreshHome();
}

function downloadJson(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = el("a");
  a.href = url; a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$("data-export").onclick = () => {
  downloadJson(Store.exportAll(), `naeil-backup-${today()}.json`);
  toast("내보냈습니다. 다운로드 폴더를 확인하세요.");
};

$("data-import").onchange = (event) => {
  const file = event.target.files && event.target.files[0];
  event.target.value = "";
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const data = JSON.parse(String(reader.result));
      if (!confirm("지금 데이터를 이 파일의 내용으로 바꿀까요? 되돌릴 수 없습니다.")) return;
      Store.importAll(data);
      await reloadAll();
      toast("가져왔습니다.");
    } catch (e) {
      showError(e instanceof SyntaxError ? new Error("JSON 파일이 아닙니다.") : e);
    }
  };
  reader.readAsText(file);
};

async function useSample() {
  if (!Store.isEmpty() && !confirm("지금 데이터가 샘플로 바뀝니다. 계속할까요?")) return;
  Store.loadSample();
  await reloadAll();
  toast("샘플 데이터를 넣었습니다.");
}
$("data-sample").onclick = () => useSample().catch(showError);
$("welcome-sample").onclick = () => useSample().catch(showError);

$("data-clear").onclick = async () => {
  if (!confirm("이 브라우저에 저장된 내일 데이터를 모두 지울까요? 되돌릴 수 없습니다.")) return;
  Store.clearAll();
  await reloadAll();
  toast("모두 지웠습니다.");
};

// ---- 시작 ----

loadBrand().catch(() => {});
S.selectedDay = ymd(new Date());   // 처음엔 오늘을 고른 날짜로 둔다
loadCategories().then(loadTodos).catch(() => loadTodos().catch(() => {}));   // 분류를 먼저 읽어 색·드롭다운을 채운다
loadCareer().catch(() => {});      // 관심 공고 마감일을 캘린더에 반영하려고 미리 읽는다

// 새로고침했을 때 보던 화면(주소의 #탭/하위탭)을 연다. 없거나 잘못된 값이면 대시보드를 연다.
(function restoreView() {
  const [tab, sub] = INITIAL_HASH.replace(/^#/, "").split("/");
  const open = VALID_VIEWS.tabs.includes(tab) ? tab : "home";
  if (open === "career" && VALID_VIEWS.career.includes(sub)) showSubtab(sub);
  if (open === "english" && VALID_VIEWS.english.includes(sub)) showEnSubtab(sub);
  showTab(open);
  viewReady = true;
  saveView();
})();

// ---- 공고 붙여넣기 등록 ----
// AI 키가 등록돼 있으면 AI가 항목을 나눠 담는다(실패하면 기본 정리로 담는다). 키가 없으면 기본 정리만 쓴다.
// 기본 정리: "회사명:·공고명:·마감:" 이름표와 링커리어식 [회사] 제목 [모집분야]... 형식을 읽는다.

$("paste-add").onclick = async () => {
  const text = $("paste-text").value.trim();
  if (!text) { toast("붙여넣은 공고 내용이 없습니다.", true); return; }
  const btn = $("paste-add");
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = "등록하는 중…";
  try {
    let name = "", deadline = "", aiFailed = false, done = false, created = null;
    if (Store.getAi().key && !/^https?:\/\/\S+$/.test(text)) {
      try {
        const job = await aiParseJob(text);
        created = await api("POST", "/api/companies", job);
        name = job.name; deadline = job.deadline; done = true;
      } catch (e) { aiFailed = true; }
    }
    if (!done) {
      const result = await api("POST", "/api/career/paste", { text });
      created = result.company;
      name = result.parsed.name; deadline = result.parsed.deadline;
    }
    $("paste-text").value = "";
    let fitFailed = false;
    if (created && shouldAutoFit()) {
      btn.textContent = "연관성 작성 중…";
      try { await writeFit(created); } catch (e) { fitFailed = true; }
    }
    await loadCareer();
    toast(`등록했습니다: ${name}` + (deadline ? ` · 마감 ${deadline}` : " · 마감일은 찾지 못했습니다") +
      (aiFailed ? " (AI 정리에 실패해 기본 정리로 담았습니다)" : "") +
      (fitFailed ? " (연관성 작성은 실패했습니다. 카드의 버튼으로 다시 시도하세요)" : ""));
  } catch (e) { showError(e); }
  finally { btn.disabled = false; btn.textContent = label; }
};
