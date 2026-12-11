// ---- 이름과 색 (custom/brand.json) ----

// 내일(배포판)의 화면 코드. 서버 대신 store.js가 브라우저 저장소로 api()에 답한다.
// 할 일·캘린더, 취업(공고·칸반), 면접 영어 표현을 다룬다. 새 기능(체크리스트·통계·퀴즈 등)은 extras.js에 있다.

// ---- 이름과 색 ----

async function loadBrand() {
  const brand = await api("GET", "/api/brand");
  document.title = brand.name;
  $("brand-name").textContent = "✈️ " + brand.name;
  $("brand-tagline").textContent = brand.tagline || "";
  if (brand.accent) document.documentElement.style.setProperty("--accent", brand.accent);
}

// ---- 할 일 목록 ----

// 분류 목록(이름·색)을 읽어 추가 창의 드롭다운을 채운다. custom/분류.json에서 온다.
async function loadCategories() {
  const data = await api("GET", "/api/categories");
  S.categories = data.categories || [];
  const select = $("todo-category");
  if (select) {
    select.innerHTML = "";
    for (const c of S.categories) {
      const option = el("option", "", c.name);
      option.value = c.name;
      select.append(option);
    }
    paintCatSelect(select);
  }
  renderLegend();
  renderFilter();
}

// 드롭다운의 글자를 그 분류 색으로 칠하되, 어두운 글자로 또렷하게 보이게 한다.
function paintCatSelect(select) {
  const color = categoryColor(select.value);
  select.style.background = color;
  select.style.color = "#17212B";
  select.style.borderColor = color;
}

// 분류 색 범례: 색 점 + 이름. 추가 칸 위에 둔다.
function renderLegend() {
  const box = $("legend");
  if (!box) return;
  box.innerHTML = "";
  box.append(el("span", "legend-label", "분류"));
  for (const c of S.categories) {
    const chip = el("span", "legend-item");
    const dot = el("span", "legend-dot");
    dot.style.background = c.color;
    chip.append(dot, el("span", "", c.name));
    box.append(chip);
  }
}

// 분류별 필터: 전체 + 분류마다 칩. 누르면 그 분류만 보인다.
function renderFilter() {
  const box = $("filter");
  if (!box) return;
  box.innerHTML = "";
  const makeChip = (name, color) => {
    const chip = el("button", "filter-chip" + ((S.filter === name) ? " active" : ""), name || "전체");
    chip.type = "button";
    if (color) chip.style.borderColor = color;
    if (S.filter === name && color) { chip.style.background = color; chip.style.color = "#17212B"; }
    chip.onclick = () => { S.filter = name; renderFilter(); renderTodos(S.todos); };
    return chip;
  };
  box.append(makeChip(null, null));
  for (const c of S.categories) box.append(makeChip(c.name, c.color));
}

// 분류 이름 → 색. 모르는 분류면 기본(맨 앞) 색, 그것도 없으면 연회색.
function categoryColor(name) {
  const found = (S.categories || []).find((c) => c.name === name);
  if (found) return found.color;
  return (S.categories[0] && S.categories[0].color) || "#D7DEE6";
}

async function loadTodos() {
  const data = await api("GET", "/api/todos");
  S.todos = data.todos;
  renderTodos(data.todos);
  renderCalendar();
  refreshHome();
}

// 홈 탭이 열려 있으면 다시 그린다. 데이터(할 일·취업)를 늦게 받아도 요약이 채워지게 한다.
function refreshHome() {
  const page = document.querySelector('.tab-page[data-page="home"]');
  if (page && !page.hidden) renderHome();
}

// 할 일이 어떤 날짜에 걸치는지. 시작(due)~끝(end) 사이면 그 날짜에 속한다. end가 없으면 하루.
function spansDay(t, day) {
  if (!t.due) return false;
  const end = t.end || t.due;
  return t.due <= day && day <= end;
}

// 오늘 날짜(YYYY-MM-DD).
function today() { return ymd(new Date()); }

// D-Day: 오늘 기준 남은 날. 마감(끝 날짜 또는 due)까지 D-3, 당일 D-DAY, 지나면 D+2.
function dday(t) {
  const target = t.end || t.due;
  if (!target) return "";
  const ms = new Date(target + "T00:00:00") - new Date(today() + "T00:00:00");
  const days = Math.round(ms / 86400000);
  if (days === 0) return "D-DAY";
  return days > 0 ? `D-${days}` : `D+${-days}`;
}

// 할 일 탭. 캘린더에서 고른 날짜에 걸치는 할 일만, 분류 필터를 거쳐 예정/완료 두 칸으로 보인다.
// 검색어가 있으면 날짜 대신 검색 결과를 예정/완료로 나눠 보인다.
function renderTodos(items) {
  const day = S.selectedDay;
  const title = $("detail-title");
  renderSummary(items);
  let base;
  if (S.search) {
    base = (items || []).filter((t) =>
      t.title.toLowerCase().includes(S.search) || (t.content || "").toLowerCase().includes(S.search));
    if (title) title.textContent = `"${S.search}" 검색 결과`;
  } else {
    base = day ? (items || []).filter((t) => spansDay(t, day)) : [];
    if (title) title.textContent = day ? `${day}의 일정` : "날짜를 선택하세요";
  }
  if (S.filter) base = base.filter((t) => t.category === S.filter);
  const planned = base.filter((t) => t.status === "예정");
  const done = base.filter((t) => t.status !== "예정");      // 완료·취소
  fillColumn($("planned-list"), planned, false, day);
  fillColumn($("done-list"), done, true, day);
  const pc = $("planned-count"), dc = $("done-count");
  if (pc) pc.textContent = planned.length;
  if (dc) dc.textContent = done.length;
}

// 오늘 요약: 오늘 할 일 수, 오늘 완료 수.
function renderSummary(items) {
  const box = $("summary");
  if (!box) return;
  box.innerHTML = "";
  const list = items || [];
  const td = today();
  const todayCount = list.filter((t) => spansDay(t, td)).length;
  const doneToday = list.filter((t) => spansDay(t, td) && t.status === "완료").length;
  const card = (label, value) => {
    const c = el("div", "sum-card");
    c.append(el("div", "sum-value", String(value)), el("div", "sum-label", label));
    return c;
  };
  box.append(card("오늘 할 일", todayCount), card("오늘 완료", doneToday));
}

// 홈 대시보드. 새 데이터를 받지 않고 이미 읽어 둔 S.todos·S.career로 요약만 그린다.
// 히어로 인사, 작은 통계 카드, 다가오는 일정(오늘부터 7일), 마감 임박 공고, 바로 가기.
function renderHome() {
  const td = today();
  const todos = S.todos || [];
  const companies = (S.career.companies || []);

  // 히어로: 브랜드 한 줄 소개 + 시간대 인사
  const hero = $("home-hero");
  if (hero) {
    hero.innerHTML = "";
    const name = ($("brand-name").textContent || "").replace(/^[^\p{L}]+/u, "").trim();
    hero.append(el("div", "hero-kicker", name || "내일"));
    hero.append(el("h2", "", "내 일을 챙기면, 내일이 달라집니다."));
    hero.append(el("p", "", "일정, 지원 현황, 면접 영어를 한곳에서 챙겨요."));
  }

  // 작은 통계: 오늘 할 일·이번 주 일정·관심 공고
  const stats = $("home-stats");
  if (stats) {
    stats.innerHTML = "";
    const weekEnd = addDays(td, 7);
    const todayCount = todos.filter((t) => spansDay(t, td) && t.status === "예정").length;
    const weekCount = todos.filter((t) => t.status === "예정" && (t.end || t.due) >= td && (t.due || "") <= weekEnd).length;
    const activeCount = companies.filter((c) => ACTIVE_STAGES.includes(stageOf(c))).length;   // 가장 진행된 단계가 결과 전인 곳
    const stat = (label, value) => {
      const c = el("div", "sum-card");
      c.append(el("div", "sum-value", String(value)), el("div", "sum-label", label));
      return c;
    };
    stats.append(stat("오늘 남은 일", todayCount), stat("이번 주 일정", weekCount), stat("결과 대기 중", activeCount));
  }

  // 다가오는 일정: 오늘부터 7일 안에 걸치는 예정 할 일을 날짜순 5개
  const up = $("home-upcoming");
  if (up) {
    up.innerHTML = "";
    const weekEnd = addDays(td, 7);
    const items = todos
      .filter((t) => t.status === "예정" && (t.end || t.due) >= td && (t.due || "") <= weekEnd)
      .sort((a, b) => (a.due || "").localeCompare(b.due || ""))
      .slice(0, 5);
    if (!items.length) up.append(el("p", "home-empty", "다가오는 일정이 없습니다."));
    for (const t of items) up.append(homeItem({
      color: categoryColor(t.category), title: t.title,
      sub: [t.category, periodText(t)].filter(Boolean).join("  ·  "),
      right: dday(t), onclick: () => { showTab("todos"); if (t.due) { S.selectedDay = t.due; renderCalendar(); renderTodos(S.todos); } },
    }));
  }

  // 다가오는 취업 일정: 서류 마감, 지원한 곳의 다음 일정. 오늘 이후 가까운 순 5개
  const dl = $("home-deadlines");
  if (dl) {
    dl.innerHTML = "";
    const items = upcomingJobEvents(7 * 60);
    if (!items.length) dl.append(el("p", "home-empty", "다가오는 취업 일정이 없습니다."));
    for (const it of items.slice(0, 5)) dl.append(homeItem({
      color: isApplied(it.c) ? "var(--accent)" : "#9AA7B4", title: `${it.c.name} · ${it.what}`,
      sub: it.date, right: ddayText(it.date),
      onclick: () => { showTab("career"); showSubtab(isApplied(it.c) ? "liked" : "sort"); },
    }));
  }

  // 바로 가기
  const quick = $("home-quick");
  if (quick) {
    quick.innerHTML = "";
    quick.append(
      button("📝 할 일 추가하기", () => { showTab("todos"); const f = $("todo-title"); if (f) f.focus(); }, "ghost"),
      button("＋ 지원 공고 추가", () => openApplyPanel(), "ghost"),
      button("✅ 지원서 체크리스트", () => { showTab("career"); showSubtab("checklist"); }, "ghost"),
      button("🅰 면접 영어 퀴즈", () => { showTab("english"); showEnSubtab("quiz"); }, "ghost"),
    );
  }

  renderHomeExtras();   // 지원 현황·처음 방문 안내 (extras.js)
}

// 홈 목록의 한 줄(색 점·제목·부제·오른쪽 값). 클릭하면 onclick을 부른다.
function homeItem({ color, title, sub, right, onclick }) {
  const row = el("div", "home-item");
  if (onclick) { row.style.cursor = "pointer"; row.onclick = onclick; }
  const dot = el("span", "home-dot");
  if (color) dot.style.background = color;
  const main = el("div", "home-item-main");
  main.append(el("div", "home-item-title", title));
  if (sub) main.append(el("div", "home-item-sub", sub));
  row.append(dot, main);
  if (right) row.append(el("div", "home-item-right", right));
  return row;
}

// 기간 글: 끝 날짜가 있고 다르면 "시작 ~ 끝", 아니면 하루.
function periodText(t) {
  if (t.end && t.end !== t.due) return `${t.due} ~ ${t.end}`;
  return t.due || "";
}

// 날짜에 days일을 더한 YYYY-MM-DD.
function addDays(ymdStr, days) {
  const d = new Date(ymdStr + "T00:00:00");
  d.setDate(d.getDate() + days);
  return ymd(d);
}

// 한 칸을 채운다. done이면 "예정으로 되돌리기", 아니면 "완료" 버튼을 둔다.
// 카드는 끌 수 있다(draggable). 끌어서 같은 칸 안의 다른 카드 앞이나 맨 끝으로 놓으면 우선순위가 바뀐다.
function fillColumn(list, items, done, day) {
  if (!list) return;
  list.innerHTML = "";
  if (!items.length) {
    const msg = !day ? "왼쪽 캘린더에서 날짜를 고르세요."
              : done ? "이 날 완료한 할 일이 없습니다." : "이 날 예정된 할 일이 없습니다.";
    list.append(el("p", "todo-empty", msg));
    return;
  }
  for (const t of items) {
    const ended = t.status !== "예정";
    const card = el("div", "todo" + (t.status === "완료" ? " done" : "") + (t.status === "취소" ? " cancelled" : ""));
    card.draggable = true;
    card.dataset.id = t.id;
    card.style.borderLeft = `4px solid ${categoryColor(t.category)}`;   // 분류 색 띠
    const body = el("div", "body");

    // 제목 줄: 중요도 표시 + 제목 + D-Day
    const titleRow = el("div", "title");
    if (t.priority && t.priority !== "보통") titleRow.append(el("span", "prio prio-" + (t.priority === "높음" ? "high" : "low"), t.priority === "높음" ? "！" : "↓"));
    titleRow.append(el("span", "", t.title));
    const dd = dday(t);
    if (dd && t.status === "예정") titleRow.append(el("span", "dday", dd));
    body.append(titleRow);

    if (t.content) body.append(el("div", "content", t.content));

    // 날짜·시간 줄
    const meta = el("div", "due");
    const period = t.end && t.end !== t.due ? `${t.due} ~ ${t.end}` : t.due;
    const timeStr = t.start_time ? (t.start_time + (t.end_time ? `~${t.end_time}` : "")) : "";
    const bits = [];
    if (period) bits.push((t.end && t.end !== t.due ? "기간 " : "") + period);
    if (timeStr) bits.push(timeStr);
    if (bits.length) meta.append(el("span", "", bits.join("  ·  ") + "  ·  "));

    // 분류 드롭다운
    const cat = el("select", "cat-select");
    for (const c of S.categories) {
      const o = el("option", "", c.name); o.value = c.name;
      if (c.name === t.category) o.selected = true;
      cat.append(o);
    }
    cat.style.color = "#17212B"; cat.style.background = categoryColor(t.category); cat.style.borderColor = categoryColor(t.category);
    cat.onchange = () => api("POST", `/api/todos/${t.id}/category`, { category: cat.value }).then(loadTodos).catch(showError);
    meta.append(cat);

    // 상태 드롭다운 (예정/완료/취소)
    const st = el("select", "status-select");
    for (const s of ["예정", "완료", "취소"]) {
      const o = el("option", "", s); o.value = s;
      if (s === t.status) o.selected = true;
      st.append(o);
    }
    st.onchange = () => api("POST", `/api/todos/${t.id}/status`, { status: st.value }).then(loadTodos).catch(showError);
    meta.append(st);

    body.append(meta);
    card.append(body);

    // 오른쪽 상단 ⋯ 메뉴: 수정 / 삭제
    const menu = el("div", "card-menu");
    const dots = button("⋯", null, "card-menu-btn");
    dots.setAttribute("aria-label", "메뉴 열기");
    const pop = el("div", "card-menu-pop");
    pop.append(button("수정", () => { closeMenus(); startEdit(card, t); }, "card-menu-item"));
    pop.append(button("삭제", () => {
      closeMenus();
      api("DELETE", `/api/todos/${t.id}`).then(loadTodos).catch(showError);
    }, "card-menu-item danger"));
    dots.onclick = (e) => {
      e.stopPropagation();
      const open = pop.classList.contains("open");
      closeMenus();
      if (!open) pop.classList.add("open");
    };
    menu.append(dots, pop);
    card.append(menu);
    list.append(card);
  }
  wireDrag(list);
}

// 열린 카드 메뉴(⋯)를 모두 닫는다.
function closeMenus() {
  for (const p of document.querySelectorAll(".card-menu-pop.open")) p.classList.remove("open");
}
document.addEventListener("click", closeMenus);   // 바깥을 누르면 메뉴를 닫는다

// 카드를 그 자리에서 편집 폼으로 바꾼다. 저장하면 /api/todos/{id}로 고치고 다시 그린다.
// 상태(예정/완료/취소)는 여기서 안 바꾼다. 카드의 상태 드롭다운이 맡는다.
function startEdit(card, t) {
  card.draggable = false;
  const form = el("form", "todo-edit");

  const titleIn = el("input", "edit-title");
  titleIn.value = t.title; titleIn.placeholder = "제목"; titleIn.required = true;

  const contentIn = el("textarea", "edit-content");
  contentIn.value = t.content || ""; contentIn.placeholder = "내용/메모"; contentIn.rows = 2;

  const dueIn = el("input", "edit-date"); dueIn.type = "date"; dueIn.value = t.due || "";
  const endIn = el("input", "edit-date"); endIn.type = "date"; endIn.value = t.end || "";
  const startTimeIn = el("input", "edit-time"); startTimeIn.type = "time"; startTimeIn.value = t.start_time || "";
  const endTimeIn = el("input", "edit-time"); endTimeIn.type = "time"; endTimeIn.value = t.end_time || "";

  const catIn = el("select", "edit-cat");
  for (const c of S.categories) {
    const o = el("option", "", c.name); o.value = c.name;
    if (c.name === t.category) o.selected = true;
    catIn.append(o);
  }

  const prioIn = el("select", "edit-prio");
  for (const p of ["높음", "보통", "낮음"]) {
    const o = el("option", "", p); o.value = p;
    if (p === t.priority) o.selected = true;
    prioIn.append(o);
  }

  const dateRow = el("div", "edit-row");
  dateRow.append(labelled("시작", dueIn), labelled("끝", endIn));
  const timeRow = el("div", "edit-row");
  timeRow.append(labelled("시작 시각", startTimeIn), labelled("끝 시각", endTimeIn));
  const pickRow = el("div", "edit-row");
  pickRow.append(labelled("분류", catIn), labelled("중요도", prioIn));

  const actions = el("div", "edit-actions");
  const save = button("저장", null, "primary"); save.type = "submit";
  const cancel = button("취소", () => loadTodos(), "link");
  actions.append(save, cancel);

  form.append(titleIn, contentIn, dateRow, timeRow, pickRow, actions);
  form.onsubmit = (e) => {
    e.preventDefault();
    const title = titleIn.value.trim();
    if (!title) { titleIn.focus(); return; }
    api("POST", `/api/todos/${t.id}`, {
      title,
      content: contentIn.value.trim(),
      due: dueIn.value || "",
      end: endIn.value || "",
      start_time: startTimeIn.value || "",
      end_time: endTimeIn.value || "",
      category: catIn.value,
      priority: prioIn.value,
    }).then(loadTodos).catch(showError);
  };

  card.innerHTML = "";
  card.classList.add("editing");
  card.append(form);
  titleIn.focus();
}

// 입력칸 하나를 작은 이름표와 함께 감싼다.
function labelled(text, input) {
  const wrap = el("label", "edit-field");
  wrap.append(el("span", "edit-label", text), input);
  return wrap;
}

// 한 칸 안의 드래그. 카드를 끌면 그 번호를 기억하고, 다른 카드 위에 오면 그 앞으로 놓을 자리를 표시한다.
// 놓으면 그 카드 앞으로(빈 곳에 놓으면 맨 끝으로) 옮기는 reorder API를 부른다. 같은 칸 안에서만 움직인다.
function wireDrag(list) {
  let dragId = null;
  list.ondragstart = (e) => {
    const card = e.target.closest(".todo");
    if (!card) return;
    dragId = card.dataset.id;
    card.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
  };
  list.ondragend = () => {
    dragId = null;
    clearMarks(list);
  };
  list.ondragover = (e) => {
    if (dragId === null) return;   // 다른 칸의 카드는 받지 않는다
    e.preventDefault();
    clearMarks(list);
    const over = e.target.closest(".todo");
    if (over && over.dataset.id !== dragId) over.classList.add("drop-before");
    else if (!over) list.classList.add("drop-end");
  };
  list.ondragleave = (e) => { if (e.target === list) clearMarks(list); };
  list.ondrop = (e) => {
    if (dragId === null) return;
    e.preventDefault();
    const over = e.target.closest(".todo");
    const before = over && over.dataset.id !== dragId ? Number(over.dataset.id) : null;
    const id = Number(dragId);
    clearMarks(list);
    api("POST", `/api/todos/${id}/reorder`, { before }).then(loadTodos).catch(showError);
  };
}

function clearMarks(list) {
  list.classList.remove("drop-end");
  for (const c of list.querySelectorAll(".todo")) c.classList.remove("drop-before", "dragging");
}

// 직접 추가하는 입력창. 적어 넣으면 바로 할 일에 더한다. 시작을 비우면 고른 날짜를 쓴다.
$("todo-form").onsubmit = async (event) => {
  event.preventDefault();
  const title = $("todo-title").value.trim();
  if (!title) return;
  const due = $("todo-due").value || S.selectedDay || "";
  const end = $("todo-end").value || "";
  const category = $("todo-category") ? $("todo-category").value : "";
  const start_time = $("todo-start-time") ? $("todo-start-time").value : "";
  const end_time = $("todo-end-time") ? $("todo-end-time").value : "";
  const priority = $("todo-priority") ? $("todo-priority").value : "";
  const content = $("todo-content") ? $("todo-content").value.trim() : "";
  try {
    await api("POST", "/api/todos", { title, due, end, category, start_time, end_time, priority, content });
    $("todo-title").value = "";
    $("todo-end").value = "";
    if ($("todo-start-time")) $("todo-start-time").value = "";
    if ($("todo-end-time")) $("todo-end-time").value = "";
    if ($("todo-content")) $("todo-content").value = "";
    $("todo-title").value = "";
    $("todo-due").value = "";
    if (due) S.selectedDay = due;     // 추가한 날짜를 선택해 바로 보이게 한다
    await loadTodos();
  } catch (e) { showError(e); }
};
// 분류를 고르면 드롭다운 색을 다시 칠한다
if ($("todo-category")) $("todo-category").onchange = () => paintCatSelect($("todo-category"));

// 되돌리기: 마지막 할 일 변경(추가·완료·삭제·분류·순서)을 한 단계 취소한다.
if ($("undo")) $("undo").onclick = () =>
  api("POST", "/api/todos/undo").then(loadTodos).catch(showError);

// 검색: 제목·내용으로 거른다. 비우면 다시 날짜 보기로 돌아간다.
if ($("search")) $("search").oninput = () => {
  S.search = $("search").value.trim().toLowerCase();
  renderTodos(S.todos);
};

// ---- 캘린더 ----
// 마감이 있는 할 일을 날짜 칸에 표시한다. 날짜를 누르면 오른쪽에 세부가 뜬다. 월을 앞뒤로 옮길 수 있다.

const DOW = ["일", "월", "화", "수", "목", "금", "토"];
let calMonth = new Date();   // 지금 보는 달(1일로 둔다)
calMonth.setDate(1);

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function selectDay(date) {
  S.selectedDay = date;
  $("todo-due").value = date;     // 등록창 마감을 고른 날짜로 맞춘다
  renderCalendar();
  renderTodos(S.todos);           // 오른쪽에 그 날의 할 일만 다시 그린다
}

function renderCalendar() {
  const box = $("calendar");
  if (!box) return;
  box.innerHTML = "";
  const year = calMonth.getFullYear(), month = calMonth.getMonth();
  $("cal-title").textContent = `${year}년 ${month + 1}월`;
  for (const name of DOW) box.append(el("div", "cal-dow", name));
  // 이 달 날짜별 할 일 모으기(기간 일정은 걸치는 모든 날에 넣는다)
  const byDay = {};
  for (const t of S.todos || []) {
    if (!t.due) continue;
    if (S.filter && t.category !== S.filter) continue;   // 필터를 캘린더에도 적용
    const start = t.due, end = t.end && t.end >= t.due ? t.end : t.due;
    for (let d = new Date(start); ymd(d) <= end; d.setDate(d.getDate() + 1)) {
      const key = ymd(d);
      (byDay[key] = byDay[key] || []).push(t);
    }
  }
  // 취업 일정을 캘린더에 함께 띄운다: 서류 마감일, 지원한 곳의 다음 일정(서류 발표·면접 등)
  const jobDeadlines = {};
  for (const c of (S.career && S.career.companies) || []) {
    for (const ev of jobEvents(c)) (jobDeadlines[ev.date] = jobDeadlines[ev.date] || []).push(`${c.name} ${ev.what}`);
  }
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const today = ymd(new Date());
  for (let i = 0; i < first; i++) box.append(el("div", "cal-cell empty"));
  for (let day = 1; day <= days; day++) {
    const date = ymd(new Date(year, month, day));
    let cls = "cal-cell";
    if (date === today) cls += " today";
    if (date === S.selectedDay) cls += " selected";
    const cell = el("div", cls);
    cell.append(el("div", "day", String(day)));
    for (const t of byDay[date] || []) {
      const end = t.end && t.end >= t.due ? t.end : t.due;
      const isRange = end !== t.due;
      // 이 날이 (일정의 시작)이거나 (한 주의 첫 칸=일요일)이면 제목을 쓴다. 아니면 이어지는 막대다.
      const dow = new Date(date + "T00:00:00").getDay();
      const showTitle = date === t.due || dow === 0 || date.endsWith("-01");
      let cls = "cal-item" + (t.status === "완료" ? " done" : "");
      if (isRange) {
        cls += " range";
        if (date === t.due) cls += " range-start";
        if (date === end) cls += " range-end";
      }
      const item = el("div", cls, showTitle ? t.title : "");
      item.style.background = categoryColor(t.category);   // 분류 색
      item.style.color = "#17212B";
      cell.append(item);
    }
    for (const text of jobDeadlines[date] || []) cell.append(el("div", "cal-item job-pin", "📌 " + text));
    cell.onclick = () => selectDay(date);
    box.append(cell);
  }
}

function moveMonth(step) {
  calMonth.setMonth(calMonth.getMonth() + step);
  renderCalendar();
}

// ---- 취업(기업·지원 현황) ----
// 기업을 등록하면 지원 현황에 '관심' 카드가 함께 생긴다. 카드를 끌어 단계를 옮긴다.

async function loadCareer() {
  S.career = await api("GET", "/api/career");
  renderCompanies();
  renderLiked();
  renderChecklists();
  renderStats();
  renderCalendar();   // 관심 기업 마감일·지원 다음 일정을 캘린더에도 반영
  refreshHome();
}

// 기업 번호 → 기업. 칸반 카드에서 기업 이름을 찾는 데 쓴다.
function companyById(id) {
  return (S.career.companies || []).find((c) => c.id === id);
}

// 한 회사의 취업 일정들: 서류 마감일, 지원한 곳이면 다음 일정(서류 발표·면접 등).
function jobEvents(c) {
  const ev = [];
  if (c.deadline) ev.push({ date: c.deadline, what: "서류 마감" });
  if (isApplied(c) && c.next_date) ev.push({ date: c.next_date, what: c.next_label || "일정" });
  return ev;
}
// 오늘부터 days일 안의 취업 일정을 날짜순으로. [{c, date, what}]
function upcomingJobEvents(days) {
  const td = today(), end = addDays(td, days);
  const out = [];
  for (const c of (S.career.companies || [])) {
    for (const ev of jobEvents(c)) if (ev.date >= td && ev.date <= end) out.push({ c, date: ev.date, what: ev.what });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
const typeLabel = (t) => (t === "경력" ? "경력직" : t);

// 기업 마감일의 D-Day. 지난 것은 "마감"으로 표시.
function jobDday(deadline) {
  if (!deadline) return "";
  const ms = new Date(deadline + "T00:00:00") - new Date(today() + "T00:00:00");
  const days = Math.round(ms / 86400000);
  if (days === 0) return "D-DAY";
  return days > 0 ? `D-${days}` : "마감";
}

// 취업 탭의 공통 도구: 지금 단계, 지원 여부, 날짜 계산.

// 지금 단계는 여러 개일 수 있다(예: 지원완료 + 서류합격).
// stagesOf: 거친 단계들(없으면 아직 지원 전), stageOf: 그 중 가장 진행된 단계.
const stagesOf = (c) => {
  const a = (S.career.applications || []).find((x) => x.company_id === c.id);
  return a && Array.isArray(a.stages) ? a.stages : [];
};
const stageOf = (c) => {
  const a = (S.career.applications || []).find((x) => x.company_id === c.id);
  return a ? a.stage : "관심";
};
const appOf = (c) => (S.career.applications || []).find((x) => x.company_id === c.id);
const isApplied = (c) => stagesOf(c).length > 0;
const ACTIVE_STAGES = ["지원완료", "서류합격", "면접"];   // 아직 결과가 나지 않은 단계

// 날짜까지 남은 날. 지난 날은 past=true.
function daysLeft(date) {
  if (!date) return null;
  return Math.round((new Date(date + "T00:00:00") - new Date(today() + "T00:00:00")) / 86400000);
}
function ddayText(date) {
  const n = daysLeft(date);
  if (n === null) return "";
  return n === 0 ? "D-DAY" : n > 0 ? `D-${n}` : `D+${-n}`;
}

// 취업 탭은 두 곳이다.
//   공고 정리: 관심 있는 회사와 직무를 메모해 둔다(아직 지원 전).
//   지원 공고: 내가 지원한 공고를 직접 적는다. 서류 마감일, 지원일, 지금 단계, 다음 일정, 메모를 적으면
//              캘린더와 대시보드에 일정이 뜬다. 공고를 가져오거나 읽어 오지 않고, 전부 내가 적는다.

const JOB_TYPES = ["신입", "인턴", "경력", "정규직", "계약직"];

// 단계 체크 묶음(여러 개 선택). 폼 안에서 쓴다. get()은 고른 단계들을 순서대로 돌려준다.
const APPLY_STAGES = ["지원완료", "서류합격", "면접", "최종합격", "불합격"];   // 지원한 곳이 거치는 단계(진행 순서)
function stageChecks(selected) {
  const wrap = el("div", "stage-checks");
  const boxes = [];
  for (const s of APPLY_STAGES) {
    const label = el("label", "deck-option");
    const cb = el("input"); cb.type = "checkbox"; cb.value = s; cb.checked = (selected || []).includes(s);
    boxes.push(cb);
    label.append(cb, el("span", "", s));
    wrap.append(label);
  }
  wrap.get = () => boxes.filter((b) => b.checked).map((b) => b.value);
  return wrap;
}
// 화면에 미리 있는 체크 묶음(id)에서 고른 단계들을 읽는다. 아무것도 안 골랐으면 지원완료.
function checkedStages(id) {
  const picked = [...$(id).querySelectorAll("input:checked")].map((b) => b.value);
  return picked.length ? picked : ["지원완료"];
}
// 카드 한 줄짜리 정보(이름표 + 값)
function infoLine(label, value, extra) {
  const line = el("div", "company-sub");
  line.append(el("span", "info-label", label + " "), el("span", "", value));
  if (extra) line.append(extra);
  return line;
}

// 날짜 + D-day 배지. 지난 날은 흐리게.
function dateLine(label, date, text) {
  const n = daysLeft(date);
  return infoLine(label, text || date, el("span", "job-dday" + (n < 0 ? " past" : ""), n < 0 ? "지남" : ddayText(date)));
}

// 카드 하나. kind: "interest"(공고 정리) 또는 "applied"(지원 공고).
function companyCard(c, kind) {
  const card = el("div", "company job-card");
  const head = el("div", "company-title");
  head.append(el("b", "", c.name));
  if (c.job_type) head.append(el("span", "type-pill", typeLabel(c.job_type)));
  if (kind === "applied") for (const s of stagesOf(c)) head.append(el("span", "stage-pill stage-" + s, s));
  card.append(head);

  const sub = [(c.roles || []).join(", "), c.industry].filter(Boolean).join("  ·  ");
  if (sub) card.append(el("div", "company-sub", sub));

  if (c.deadline) card.append(dateLine("서류 마감", c.deadline));
  if (kind === "applied") {
    if (c.applied_at) card.append(infoLine("지원일", c.applied_at));
    if (c.next_date || c.next_label) {
      const text = [c.next_label, c.next_date].filter(Boolean).join(" · ");
      card.append(c.next_date ? dateLine("다음 일정", c.next_date, text) : infoLine("다음 일정", text));
    }
  }
  if (c.memo) card.append(el("div", "company-detail-body job-memo", c.memo));
  if (c.url && /^https?:\/\//i.test(c.url)) {
    const a = el("a", "company-meta", "채용공고 열기");
    a.href = c.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    card.append(a);
  }

  if (kind === "applied") {
    const app = appOf(c);
    const row = el("div", "stage-buttons");
    const mine = stagesOf(c);
    for (const s of (S.career.stages || []).filter((x) => x !== "관심")) {
      // 여러 단계를 동시에 켤 수 있다. 눌러서 켜고 끄되, 지원한 곳은 한 단계는 남아 있어야 한다.
      const on = mine.includes(s);
      const b = button((on ? "✓ " : "") + s, () => {
        const next = on ? mine.filter((x) => x !== s) : mine.concat(s);
        if (!next.length) { toast("단계를 하나 이상 켜 두어야 합니다.", true); return; }
        if (app) api("POST", `/api/applications/${app.id}/stages`, { stages: next }).then(loadCareer).catch(showError);
      }, "stage-btn" + (on ? " on stage-" + s : ""));
      b.setAttribute("aria-pressed", on ? "true" : "false");
      row.append(b);
    }
    card.append(row);
  }

  const actions = el("div", "actions");
  if (kind === "interest") actions.append(button("지원했어요", () => openJobForm(card, c, "apply")));
  actions.append(button("수정", () => openJobForm(card, c, kind), "ghost"));
  actions.append(button("삭제", () => {
    if (!confirm(`${c.name}을(를) 지울까요?`)) return;
    api("DELETE", `/api/companies/${c.id}`).then(loadCareer).catch(showError);
  }, "link"));
  card.append(actions);
  return card;
}

// 카드 자리에 수정 폼을 연다. mode: "interest"(공고 정리 수정), "applied"(지원 공고 수정), "apply"(공고 정리 → 지원 공고).
function openJobForm(card, c, mode) {
  card.innerHTML = "";
  const form = el("form", "job-form");
  const input = (ph, value, type) => { const i = el("input"); i.type = type || "text"; i.placeholder = ph; i.value = value || ""; return i; };
  const name = input("회사명 *", c.name);
  const roles = input("직무 (쉼표로 여러 개)", (c.roles || []).join(", "));
  const type = el("select");
  for (const v of ["", ...JOB_TYPES]) { const o = el("option", "", v ? typeLabel(v) : "채용형태 (선택 안 함)"); o.value = v; type.append(o); }
  type.value = c.job_type || "";
  const deadline = input("", c.deadline, "date");
  const url = input("채용공고 링크 (선택)", c.url, "url");
  const memo = el("textarea"); memo.rows = 3; memo.placeholder = "메모"; memo.value = c.memo || "";
  form.append(el("b", "", mode === "apply" ? `${c.name} 지원 정보` : "수정"), name, roles, labelled("채용형태", type), labelled("서류 마감일", deadline));

  let applied, nextDate, nextLabel, stage;
  if (mode !== "interest") {
    applied = input("", c.applied_at || (mode === "apply" ? today() : ""), "date");
    stage = stageChecks(mode === "apply" ? ["지원완료"] : stagesOf(c));
    nextDate = input("", c.next_date, "date");
    nextLabel = input("다음 일정 이름 (예: 서류 발표, 1차 면접)", c.next_label);
    const row = el("div", "edit-row"); row.append(labelled("지원일", applied), labelled("지금 단계", stage));
    const row2 = el("div", "edit-row"); row2.append(labelled("다음 일정 날짜", nextDate), labelled("일정 이름", nextLabel));
    form.append(row, row2);
  }
  form.append(url, memo);

  const actions = el("div", "edit-actions");
  const save = button("저장", null, "primary"); save.type = "submit";
  actions.append(save, button("취소", () => loadCareer(), "link"));
  form.append(actions);

  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!name.value.trim()) { name.focus(); return; }
    const fields = {
      name: name.value.trim(), job_type: type.value, deadline: deadline.value, url: url.value.trim(), memo: memo.value.trim(),
      roles: roles.value.split(",").map((r) => r.trim()).filter(Boolean),
    };
    if (mode !== "interest") Object.assign(fields, { applied_at: applied.value, next_date: nextDate.value, next_label: nextLabel.value.trim() });
    try {
      await api("POST", `/api/companies/${c.id}`, fields);
      if (mode !== "interest") {
        const app = appOf(c);
        const picked = stage.get();
        if (app && picked.length) await api("POST", `/api/applications/${app.id}/stages`, { stages: picked });
      }
      await loadCareer();
      if (mode === "apply") { showSubtab("liked"); toast(`${fields.name}을(를) 지원 공고로 옮겼습니다.`); }
    } catch (err) { showError(err); }
  };
  card.append(form);
  name.focus();
}

// 서류 마감이 가까운 순(마감일 있는 것 먼저)
function byDeadline(a, b) { return (a.deadline || "9999").localeCompare(b.deadline || "9999"); }
// 다음 일정이 가까운 순. 지난 일정과 일정 없는 것은 뒤로.
function byNext(a, b) {
  const key = (c) => {
    const n = daysLeft(c.next_date);
    return n === null ? "3" : n < 0 ? "2" + c.next_date : "1" + c.next_date;
  };
  return key(a).localeCompare(key(b));
}

// 공고 정리 목록. 마감 지난 것은 기본으로 숨긴다.
function renderCompanies() {
  const box = $("company-list");
  if (!box) return;
  box.innerHTML = "";
  let list = (S.career.companies || []).filter((c) => !isApplied(c));
  const td = today();
  const past = list.filter((c) => c.deadline && c.deadline < td);
  if (!S.showPast) list = list.filter((c) => !(c.deadline && c.deadline < td));
  if (past.length) {
    box.append(button(S.showPast ? "마감 지난 공고 숨기기" : `마감 지난 공고 보기 (${past.length})`,
      () => { S.showPast = !S.showPast; renderCompanies(); }, "link"));
  }
  if (!list.length) {
    box.append(el("p", "muted small", "적어 둔 공고가 없습니다. 오른쪽 위 ＋ 버튼으로 관심 있는 회사와 직무를 적어 보세요."));
    return;
  }
  for (const c of list.sort(byDeadline)) box.append(companyCard(c, "interest"));
}

// 지원 공고: 지원한 곳. 다음 일정이 가까운 순. 오른쪽은 단계별 보드.
function renderLiked() {
  const box = $("liked-list");
  if (!box) return;
  box.innerHTML = "";
  const applied = (S.career.companies || []).filter(isApplied).sort(byNext);
  if (!applied.length) {
    box.append(el("p", "muted small", "지원한 공고가 없습니다. 오른쪽 위 ＋ 버튼으로 지원한 공고를 적어 보세요."));
  } else {
    for (const c of applied) box.append(companyCard(c, "applied"));
  }
  renderStageBoard(applied);
}

// 단계별 보드: 지원완료·서류합격·면접·최종합격·불합격 칸에 회사가 모여 한눈에 보인다.
function renderStageBoard(applied) {
  const box = $("stage-board");
  if (!box) return;
  box.innerHTML = "";
  for (const s of (S.career.stages || []).filter((x) => x !== "관심")) {
    const col = el("div", "board-col");
    const here = applied.filter((c) => stagesOf(c).includes(s));   // 여러 단계를 켠 회사는 해당하는 칸마다 나온다
    col.append(el("div", "board-head stage-" + s, `${s} ${here.length}`));
    const body = el("div", "board-body");
    for (const c of here) body.append(el("div", "board-card", c.name));
    if (!here.length) body.append(el("div", "board-empty", "—"));
    col.append(body);
    box.append(col);
  }
}

// ＋ 버튼: 입력 칸을 펼치고 접는다.
function wireAddToggle(buttonId, panelId, firstFieldId) {
  const b = $(buttonId), p = $(panelId);
  if (!b || !p) return;
  b.onclick = () => {
    p.hidden = !p.hidden;
    b.textContent = p.hidden ? "＋ 추가" : "닫기";
    b.classList.toggle("ghost", !p.hidden);
    if (!p.hidden) $(firstFieldId).focus();
  };
}
function closeAddPanel(buttonId, panelId) {
  $(panelId).hidden = true;
  $(buttonId).textContent = "＋ 추가";
  $(buttonId).classList.remove("ghost");
}
// 홈의 바로 가기에서 부른다: 지원 공고 탭을 열고 입력 칸을 펼친다.
function openApplyPanel() {
  showTab("career"); showSubtab("liked");
  if ($("apply-panel").hidden) $("apply-add").click(); else $("ap-name").focus();
}
wireAddToggle("interest-add", "interest-panel", "co-name");
wireAddToggle("apply-add", "apply-panel", "ap-name");

// 공고 정리에 추가
if ($("company-form")) $("company-form").onsubmit = async (event) => {
  event.preventDefault();
  const name = $("co-name").value.trim();
  if (!name) return;
  try {
    await api("POST", "/api/companies", {
      name, job_type: $("co-type").value,
      roles: $("co-roles").value.split(",").map((r) => r.trim()).filter(Boolean),
      industry: $("co-industry").value.trim(), url: $("co-url").value.trim(),
      deadline: $("co-deadline").value, memo: $("co-memo").value.trim(),
    });
    $("company-form").reset();
    closeAddPanel("interest-add", "interest-panel");
    await loadCareer();
    toast(`${name}을(를) 적었습니다.`);
  } catch (e) { showError(e); }
};

// 지원 공고에 바로 추가(공고 정리를 거치지 않고)
if ($("apply-form")) {
  $("ap-date").value = today();
  // 지금 단계: 여러 개를 동시에 고를 수 있다(예: 지원완료 + 서류합격)
  $("ap-stages").append(...[...stageChecks(["지원완료"]).children]);
  $("apply-form").onsubmit = async (event) => {
    event.preventDefault();
    const name = $("ap-name").value.trim();
    if (!name) return;
    try {
      await api("POST", "/api/companies", {
        name, stages: checkedStages("ap-stages"), job_type: $("ap-type").value,
        roles: $("ap-roles").value.split(",").map((r) => r.trim()).filter(Boolean),
        deadline: $("ap-deadline").value, applied_at: $("ap-date").value,
        next_date: $("ap-next-date").value, next_label: $("ap-next-label").value.trim(),
        url: $("ap-url").value.trim(), memo: $("ap-memo").value.trim(),
      });
      $("apply-form").reset();
      $("ap-date").value = today();
      closeAddPanel("apply-add", "apply-panel");
      await loadCareer();
      toast(`${name} 지원 공고를 저장했습니다.`);
    } catch (e) { showError(e); }
  };
}

// 취업 탭의 하위 탭(공고 정리 / 관심 공고) 전환
function showSubtab(name) {
  for (const t of document.querySelectorAll(".subtab")) t.classList.toggle("active", t.dataset.subtab === name);
  for (const p of document.querySelectorAll(".subpage")) p.hidden = p.dataset.subpage !== name;
  if (name === "checklist") renderChecklists();
  if (name === "stats") renderStats();
  saveView();
}
for (const t of document.querySelectorAll(".subtab")) t.onclick = () => showSubtab(t.dataset.subtab);
showSubtab("sort");


// ---- My Expressions: 저장·목록·검색·필터·수정·삭제 ----

const EXPR_LABELS = { daily: "일상", business: "비즈니스", interview: "면접" };
const EXPR_IDS = ["daily", "business", "interview"];
let exprSearch = "";       // 검색어
let exprFilter = "";       // 카테고리 필터. ""이면 전체
let exprCache = [];        // 마지막으로 읽은 표현 목록

async function loadExpressions() {
  try {
    const q = encodeURIComponent(exprSearch);
    const c = encodeURIComponent(exprFilter);
    const data = await api("GET", `/api/expressions?q=${q}&category=${c}`);
    exprCache = data.expressions || [];
    renderExpressions(exprCache);
  } catch (e) { showError(e); }
}

// 카테고리 필터 칩(전체/일상/비즈니스/뉴스).
function renderExprFilter() {
  const box = $("expr-filter");
  if (!box) return;
  box.innerHTML = "";
  const chip = (id, label) => button(label, () => { exprFilter = id; renderExprFilter(); loadExpressions(); },
    "filter-chip" + (exprFilter === id ? " active" : ""));
  box.append(chip("", "전체"));
  for (const id of EXPR_IDS) box.append(chip(id, EXPR_LABELS[id]));
}

// 표현 목록을 그린다. 각 카드에서 수정·삭제할 수 있다.
function renderExpressions(items) {
  const box = $("expr-list");
  if (!box) return;
  box.innerHTML = "";
  if (!items.length) {
    box.append(el("p", "muted small", "저장한 표현이 없습니다. 위에서 면접·업무에서 쓸 표현을 직접 추가해 보세요."));
    return;
  }
  for (const e of items) box.append(exprCard(e));
}

function exprCard(e) {
  const card = el("div", "expr-item");
  const head = el("div", "expr-head");
  head.append(el("b", "", e.term));
  head.append(el("span", "pill expr-cat", EXPR_LABELS[e.category] || e.category));
  if (e.wrong_count > 0) head.append(el("span", "pill expr-wrong", `틀림 ${e.wrong_count}`));
  card.append(head);
  if (e.meaning) card.append(el("div", "expr-meaning", e.meaning));
  if (e.situation) card.append(el("div", "expr-situation muted small", "상황: " + e.situation));
  if (e.example) card.append(el("div", "expr-example muted small", "예) " + e.example));
  if (e.source) card.append(el("div", "expr-foot muted small", e.source));
  const actions = el("div", "actions");
  actions.append(button("수정", () => openExprEdit(card, e), "link"));
  actions.append(button("삭제", () =>
    api("DELETE", `/api/expressions/${e.id}`).then(loadExpressions).catch(showError), "link"));
  card.append(actions);
  return card;
}

// 카드 자리에 수정 폼을 연다. 저장하면 목록을 다시 읽는다.
function openExprEdit(card, e) {
  card.innerHTML = "";
  const form = el("div", "expr-add");
  const term = el("input"); term.value = e.term; term.placeholder = "영어 표현 *";
  const meaning = el("input"); meaning.value = e.meaning; meaning.placeholder = "한국어 뜻";
  const situation = el("input"); situation.value = e.situation; situation.placeholder = "사용 상황";
  const example = el("input"); example.value = e.example; example.placeholder = "예문";
  const source = el("input"); source.value = e.source; source.placeholder = "출처";
  const category = el("select");
  for (const id of EXPR_IDS) {
    const o = el("option", "", EXPR_LABELS[id]); o.value = id;
    if (e.category === id) o.selected = true;
    category.append(o);
  }
  form.append(term, meaning, situation, example, source, category);
  const row = el("div", "actions");
  row.append(button("저장", () => {
    if (!term.value.trim()) { alert("영어 표현을 적어 주세요."); return; }
    api("POST", `/api/expressions/${e.id}`, {
      term: term.value.trim(), meaning: meaning.value.trim(), situation: situation.value.trim(),
      example: example.value.trim(), source: source.value.trim(), category: category.value,
    }).then(loadExpressions).catch(showError);
  }, ""));
  row.append(button("취소", () => loadExpressions(), "link"));
  form.append(row);
  card.append(form);
}

if ($("expr-form")) $("expr-form").onsubmit = (ev) => {
  ev.preventDefault();
  const term = $("ex-term").value.trim();
  if (!term) { alert("영어 표현을 적어 주세요."); return; }
  api("POST", "/api/expressions", {
    term, meaning: $("ex-meaning").value.trim(), situation: $("ex-situation").value.trim(),
    example: $("ex-example").value.trim(), source: $("ex-source").value.trim(),
    category: $("ex-category").value,
  }).then(() => { $("expr-form").reset(); $("ex-category").value = "interview"; loadExpressions(); })
    .catch(showError);
};

if ($("expr-search")) $("expr-search").oninput = () => {
  exprSearch = $("expr-search").value.trim();
  loadExpressions();
};

