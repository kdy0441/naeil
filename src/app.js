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
    const likedCount = companies.filter((c) => c.liked).length;
    const stat = (label, value) => {
      const c = el("div", "sum-card");
      c.append(el("div", "sum-value", String(value)), el("div", "sum-label", label));
      return c;
    };
    stats.append(stat("오늘 남은 일", todayCount), stat("이번 주 일정", weekCount), stat("관심 공고", likedCount));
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

  // 마감 임박 공고: 마감일이 오늘 이후인 공고를 가까운 순 5개
  const dl = $("home-deadlines");
  if (dl) {
    dl.innerHTML = "";
    const items = companies
      .filter((c) => c.deadline && c.deadline >= td)
      .sort((a, b) => a.deadline.localeCompare(b.deadline))
      .slice(0, 5);
    if (!items.length) dl.append(el("p", "home-empty", "등록된 마감 공고가 없습니다."));
    for (const c of items) dl.append(homeItem({
      color: "var(--accent)", title: c.name,
      sub: [c.industry, c.deadline].filter(Boolean).join("  ·  "),
      right: jobDday(c.deadline), onclick: () => showTab("career"),
    }));
  }

  // 바로 가기
  const quick = $("home-quick");
  if (quick) {
    quick.innerHTML = "";
    quick.append(
      button("📝 할 일 추가하기", () => { showTab("todos"); const f = $("todo-title"); if (f) f.focus(); }, "ghost"),
      button("💼 공고 등록하기", () => { showTab("career"); showSubtab("sort"); }, "ghost"),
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
  // 하트(관심)한 기업의 지원 마감일을 캘린더에 함께 띄운다(취업 ↔ 캘린더 단일 데이터 연결)
  const jobDeadlines = {};
  for (const c of (S.career && S.career.companies) || []) {
    if (c.liked && c.deadline) {
      (jobDeadlines[c.deadline] = jobDeadlines[c.deadline] || []).push(c);
    }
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
    // 관심 기업(관심도 상)의 지원 마감일 표시
    for (const c of jobDeadlines[date] || []) {
      const pin = el("div", "cal-item job-pin", "📌 " + c.name + " 마감");
      cell.append(pin);
    }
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
  renderPrefs();
  renderCalendar();   // 하트한 기업 마감일을 캘린더에도 반영
  refreshHome();
}

// 기업 번호 → 기업. 칸반 카드에서 기업 이름을 찾는 데 쓴다.
function companyById(id) {
  return (S.career.companies || []).find((c) => c.id === id);
}

// 직무 목록에서 채용형태 배지를 뽑는다(인턴·신입·정규직·계약직). 없으면 "".
function employmentLabel(roles) {
  const text = (roles || []).join(" ");
  for (const kind of ["인턴", "신입", "정규직", "계약직"]) if (text.includes(kind)) return kind;
  return "";
}

// 기업 마감일의 D-Day. 지난 것은 "마감"으로 표시.
function jobDday(deadline) {
  if (!deadline) return "";
  const ms = new Date(deadline + "T00:00:00") - new Date(today() + "T00:00:00");
  const days = Math.round(ms / 86400000);
  if (days === 0) return "D-DAY";
  return days > 0 ? `D-${days}` : "마감";
}

// 기업 카드 하나를 만든다. mode="sort"면 하트 토글, mode="liked"면 단계 선택을 오른쪽에 둔다.
function companyCard(c, mode) {
  const card = el("details", "company");
  const head = el("summary", "company-head");
  // 펼치기 전에도 보이는 요약: 회사명(+연관도) · 직무 · 위치 · 마감(D-Day)
  const main = el("div", "company-summary");
  const titleLine = el("div", "company-title");
  titleLine.append(el("b", "", c.name));
  if (c.interest && c.interest !== "중") titleLine.append(el("span", "rel-badge rel-" + c.interest, c.interest));
  const match = jobMatch(c);   // 내 조건과 맞으면 표시(prefs.js)
  if (match) {
    const badge = el("span", "match-badge " + match.level, match.text);
    badge.title = "내 조건(관심 직무·채용형태)과 비교한 결과입니다.";
    titleLine.append(badge);
  }
  main.append(titleLine);
  const sub1 = [employmentLabel(c.roles) || (c.roles || []).join(", "), c.location].filter(Boolean).join(" · ");
  const roleText = (c.roles || []).join(", ");
  if (roleText) main.append(el("div", "company-sub", roleText));
  if (c.location) main.append(el("div", "company-sub", "📍 " + c.location));
  if (c.deadline) {
    const dd = jobDday(c.deadline);
    const line = el("div", "company-sub");
    line.append(el("span", "", "마감 " + c.deadline + " "));
    if (dd) line.append(el("span", "job-dday", dd));
    main.append(line);
  }
  head.append(main);

  const right = el("span", "company-head-right");
  if (mode === "sort") {
    // 하트 토글: 켜면 관심 공고로 담기고 마감일이 캘린더에 뜬다
    const heart = el("button", "heart" + (c.liked ? " on" : ""), c.liked ? "♥" : "♡");
    heart.type = "button";
    heart.title = c.liked ? "관심 해제" : "관심 공고로";
    heart.onclick = (e) => { e.preventDefault(); e.stopPropagation();
      api("POST", `/api/companies/${c.id}`, { liked: !c.liked }).then(loadCareer).catch(showError); };
    right.append(heart);
  }
  head.append(right);
  card.append(head);

  // 관심 공고: 단계 버튼을 한 줄에 여러 개 둔다. 지금 단계는 강조. 누르면 바로 바뀐다.
  if (mode === "liked") {
    const app = (S.career.applications || []).find((a) => a.company_id === c.id);
    const row = el("div", "stage-buttons");
    for (const s of S.career.stages || []) {
      const b = el("button", "stage-btn" + (app && app.stage === s ? " on stage-" + s : ""), s);
      b.type = "button";
      b.onclick = (e) => { e.preventDefault(); e.stopPropagation();
        if (app) api("POST", `/api/applications/${app.id}/stage`, { stage: s }).then(loadCareer).catch(showError); };
      row.append(b);
    }
    card.append(row);
  }

  if (c.url) {
    const a = el("a", "company-meta", "채용공고 열기");
    a.href = c.url; a.target = "_blank";
    card.append(a);
  }
  const detailDefs = [["duties", "담당 업무"], ["preferred", "우대사항"],
                      ["required", "필수 경험·역량"], ["fit", "내 활동과의 연관성"], ["analysis", "기업 분석"]];
  for (const [key, label] of detailDefs) {
    if (c[key]) {
      const sec = el("div", "company-detail");
      sec.append(el("div", "company-detail-label", label));
      sec.append(el("div", "company-detail-body", c[key]));
      card.append(sec);
    }
  }
  const actions = el("div", "actions");
  if (Store.getProfile().summary && Store.getAi().key) {
    actions.append(button("연관성 작성 (AI)", (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true; btn.textContent = "작성 중…";
      writeFit(c).then(() => { toast("연관성을 작성했습니다."); return loadCareer(); })
        .catch((e) => { showError(e); btn.disabled = false; btn.textContent = "연관성 작성 (AI)"; });
    }, "ghost"));
  }
  actions.append(button("삭제", () =>
    api("DELETE", `/api/companies/${c.id}`).then(loadCareer).catch(showError), "link"));
  card.append(actions);
  return card;
}

// 마감 임박 순 정렬(마감일 있는 것 먼저). 마감 지난 것은 뒤로.
function byDeadline(a, b) { return (a.deadline || "9999").localeCompare(b.deadline || "9999"); }

// 공고 정리: 모든 공고. 마감 지난 것은 기본으로 숨기고 토글로 본다.
function renderCompanies() {
  const box = $("company-list");
  if (!box) return;
  box.innerHTML = "";
  let companies = S.career.companies || [];
  const td = today();
  const past = companies.filter((c) => c.deadline && c.deadline < td);
  if (!S.showPast) companies = companies.filter((c) => !(c.deadline && c.deadline < td));
  const onlyMatch = Store.getPrefs().onlyMatch;
  if (onlyMatch) companies = companies.filter((c) => jobMatch(c));
  companies = companies.slice().sort(byMatchThenDeadline);
  if (past.length) {
    box.append(button(S.showPast ? "지난 공고 숨기기" : `지난 공고 보기 (${past.length})`,
      () => { S.showPast = !S.showPast; renderCompanies(); }, "link"));
  }
  if (!companies.length) {
    box.append(el("p", "muted small", onlyMatch
      ? "내 조건에 맞는 공고가 없습니다. 조건을 바꾸거나 '맞는 공고만 보기'를 꺼 보세요."
      : "표시할 공고가 없습니다. 위에서 공고를 붙여넣거나 직접 등록해 보세요."));
    return;
  }
  for (const c of companies) box.append(companyCard(c, "sort"));
}

// 관심 공고: 하트한 공고만. 왼쪽은 회사별 단계 버튼, 오른쪽은 단계별 보드.
function renderLiked() {
  const box = $("liked-list");
  if (!box) return;
  box.innerHTML = "";
  const liked = (S.career.companies || []).filter((c) => c.liked).sort(byDeadline);
  if (!liked.length) {
    box.append(el("p", "muted small", "하트(♥)한 공고가 없습니다. '공고 정리'에서 관심 공고를 담아 보세요."));
  } else {
    for (const c of liked) box.append(companyCard(c, "liked"));
  }
  renderStageBoard(liked);
}

// 단계별 보드: 지원완료·서류합격·면접·최종합격·불합격 칸에 회사가 모여 한눈에 보인다.
function renderStageBoard(liked) {
  const box = $("stage-board");
  if (!box) return;
  box.innerHTML = "";
  const apps = S.career.applications || [];
  const stageOf = (c) => { const a = apps.find((x) => x.company_id === c.id); return a ? a.stage : "관심"; };
  // '관심'(아직 지원 전)은 보드에서 빼고, 진행 단계만 칸으로 보인다.
  const stages = (S.career.stages || []).filter((s) => s !== "관심");
  for (const s of stages) {
    const col = el("div", "board-col");
    const here = liked.filter((c) => stageOf(c) === s);
    col.append(el("div", "board-head stage-" + s, `${s} ${here.length}`));
    const body = el("div", "board-body");
    for (const c of here) body.append(el("div", "board-card", c.name));
    if (!here.length) body.append(el("div", "board-empty", "—"));
    col.append(body);
    box.append(col);
  }
}

// 기업 등록
if ($("company-form")) $("company-form").onsubmit = async (event) => {
  event.preventDefault();
  const name = $("co-name").value.trim();
  if (!name) return;
  const roles = $("co-roles").value.split(",").map((r) => r.trim()).filter(Boolean);
  const fields = {
    name, roles,
    industry: $("co-industry").value.trim(),
    url: $("co-url").value.trim(),
    deadline: $("co-deadline").value,
    analysis: $("co-analysis").value.trim(),
  };
  try {
    await api("POST", "/api/companies", fields);
    $("company-form").reset();
    await loadCareer();
  } catch (e) { showError(e); }
};

// 취업 탭의 하위 탭(공고 정리 / 관심 공고) 전환
function showSubtab(name) {
  for (const t of document.querySelectorAll(".subtab")) t.classList.toggle("active", t.dataset.subtab === name);
  for (const p of document.querySelectorAll(".subpage")) p.hidden = p.dataset.subpage !== name;
  if (name === "checklist") renderChecklists();
  if (name === "stats") renderStats();
  if (name === "resume") renderResume();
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

