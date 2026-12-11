// 서버 없이 쓰는 저장소. 데이터는 방문자 브라우저의 localStorage에만 남는다.
// 원래 앱은 Python 서버(/api/...)가 JSON 파일에 저장했다. 여기서는 같은 주소·같은 응답 모양을
// 브라우저 안에서 흉내 내서, 화면 코드는 api(method, path, body)를 그대로 부른다.

(function () {
  const PREFIX = "naeil.";

  const CATEGORIES = [
    { name: "일정", color: "#BFE3F5" },
    { name: "서류", color: "#C9D7F7" },
    { name: "시험", color: "#F6C2C2" },
    { name: "면접", color: "#FBE3B0" },
    { name: "공부", color: "#B8E6C8" },
  ];
  const STATUSES = ["예정", "완료", "취소"];
  const PRIORITIES = ["높음", "보통", "낮음"];
  const DEFAULT_PRIORITY = "보통";
  const STAGES = ["관심", "지원완료", "서류합격", "면접", "최종합격", "불합격"];
  const INTERESTS = ["상", "중", "하"];
  const JOB_TYPES = ["신입", "인턴", "경력", "정규직", "계약직"];   // 채용형태. 화면에서 경력은 "경력직"으로 보인다
  const EXPR_CATEGORIES = ["daily", "business", "interview"];
  const DEFAULT_EXPR_CATEGORY = "interview";
  const TIME = /^([01]?\d|2[0-3]):[0-5]\d$/;
  const KEYS = ["todos", "companies", "applications", "expressions", "checklists", "deck", "prefs"];
  const OBJECT_KEYS = ["checklists", "deck", "prefs"];   // 나머지는 목록([])으로 저장한다
  const PREF_TYPES = ["신입", "인턴", "경력", "정규직", "계약직"];   // 경력은 화면에서 "경력직"으로 보인다

  class ApiError extends Error {
    constructor(status, message) { super(message); this.status = status; }
  }

  // ---- 저장 ----
  // localStorage를 못 쓰는 환경(시크릿 모드 등)이면 이 탭이 열려 있는 동안만 메모리에 둔다.
  const memory = {};
  function read(key, fallback) {
    if (key in memory) return JSON.parse(memory[key]);
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    const text = JSON.stringify(value);
    try { localStorage.setItem(PREFIX + key, text); delete memory[key]; }
    catch (e) { memory[key] = text; }
  }
  const str = (v) => String(v == null ? "" : v).trim();
  const nextId = (items) => items.reduce((m, i) => (Number.isInteger(i.id) && i.id > m ? i.id : m), 0) + 1;
  const today = () => ymdOf(new Date());
  function ymdOf(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function plusDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return ymdOf(d); }

  // ---- 할 일 ----
  const timeOf = (v) => (TIME.test(str(v)) ? str(v) : "");
  const categoryNames = () => CATEGORIES.map((c) => c.name);
  const validCategory = (c) => (categoryNames().includes(str(c)) ? str(c) : CATEGORIES[0].name);

  function cleanTodo(row) {
    if (!row || typeof row !== "object") return null;
    const title = str(row.title);
    if (!title) return null;
    const due = str(row.due);
    let end = str(row.end);
    if (end && end < due) end = "";
    return {
      id: row.id, title, content: str(row.content), due, end,
      start_time: timeOf(row.start_time), end_time: timeOf(row.end_time),
      status: STATUSES.includes(row.status) ? row.status : "예정",
      category: validCategory(row.category),
      priority: PRIORITIES.includes(row.priority) ? row.priority : DEFAULT_PRIORITY,
    };
  }
  const renumber = (items) => { items.forEach((item, i) => { item.id = i + 1; }); return items; };
  const todosAll = () => renumber(read("todos", []).map(cleanTodo).filter(Boolean));
  // 바꾸기 전 목록을 한 단계 기억해 "되돌리기"에 쓴다.
  function todosSave(items) {
    write("todos_undo", { items: read("todos", []) });
    write("todos", renumber(items));
  }
  function findTodo(items, id) {
    const item = items.find((t) => t.id === id);
    if (!item) throw new ApiError(404, "그런 할 일이 없습니다.");
    return item;
  }
  function addTodo(b) {
    const title = str(b.title);
    if (!title) throw new ApiError(400, "제목이 비어 있습니다.");
    const items = todosAll();
    const item = cleanTodo({ title, content: b.content, due: b.due, end: b.end, start_time: b.start_time,
      end_time: b.end_time, category: b.category, priority: b.priority });
    items.push(item);
    todosSave(items);
    return items[items.length - 1];
  }
  function updateTodo(id, f) {
    const items = todosAll();
    const item = findTodo(items, id);
    if ("title" in f) {
      if (!str(f.title)) throw new ApiError(400, "제목이 비어 있습니다.");
      item.title = str(f.title);
    }
    for (const key of ["content", "due", "end"]) if (key in f) item[key] = str(f[key]);
    for (const key of ["start_time", "end_time"]) if (key in f) item[key] = timeOf(f[key]);
    if ("category" in f) item.category = validCategory(f.category);
    if ("priority" in f) item.priority = PRIORITIES.includes(f.priority) ? f.priority : DEFAULT_PRIORITY;
    if (item.end && item.due && item.end < item.due) item.end = "";
    todosSave(items);
    return item;
  }
  function setTodoStatus(id, status) {
    if (!STATUSES.includes(status)) throw new ApiError(400, `상태는 ${STATUSES.join(" 또는 ")}입니다.`);
    const items = todosAll();
    const item = findTodo(items, id);
    item.status = status;
    todosSave(items);
    return item;
  }
  function removeTodo(id) {
    const items = todosAll();
    findTodo(items, id);
    todosSave(items.filter((t) => t.id !== id));
  }
  // 저장 순서가 우선순위다. before 앞으로 옮기고, null이면 맨 뒤로.
  function reorderTodo(id, before) {
    const items = todosAll();
    const moving = findTodo(items, id);
    if (before != null) findTodo(items, before);
    const rest = items.filter((t) => t.id !== id);
    if (before == null) rest.push(moving);
    else rest.splice(rest.findIndex((t) => t.id === before), 0, moving);
    todosSave(rest);
    return { todos: todosAll() };
  }
  function undoTodo() {
    const saved = read("todos_undo", null);
    if (!saved) throw new ApiError(409, "되돌릴 것이 없습니다.");
    write("todos_undo", null);
    write("todos", renumber(saved.items.map(cleanTodo).filter(Boolean)));
    return { todos: todosAll() };
  }

  // ---- 기업·지원 ----
  function cleanCompany(row) {
    if (!row || typeof row !== "object") return null;
    const name = str(row.name);
    if (!name) return null;
    let roles = row.roles;
    if (typeof roles === "string") roles = roles.split(",");
    if (!Array.isArray(roles)) roles = [];
    return {
      id: row.id, name, industry: str(row.industry),
      roles: roles.map(str).filter(Boolean),
      location: str(row.location), url: str(row.url), deadline: str(row.deadline),
      analysis: str(row.analysis), interest: INTERESTS.includes(row.interest) ? row.interest : "중",
      liked: !!row.liked, duties: str(row.duties), preferred: str(row.preferred),
      required: str(row.required), fit: str(row.fit),
      // 지원 기록: 지원한 날, 다음 일정(날짜·이름), 메모
      job_type: JOB_TYPES.includes(str(row.job_type)) ? str(row.job_type) : "",
      applied_at: dateOf(row.applied_at), next_date: dateOf(row.next_date),
      next_label: str(row.next_label).slice(0, 40), memo: str(row.memo).slice(0, 2000),
    };
  }
  const dateOf = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(str(v)) ? str(v) : "");
  const companiesAll = () => read("companies", []).map(cleanCompany).filter(Boolean);
  // 지원 기록. stages: 지금까지 거친 단계 여러 개(예: 지원완료 + 서류합격). 비어 있으면 아직 지원 전(관심).
  // stage: 그 중 가장 진행된 단계(목록 순서 기준). 옛 데이터는 stage 하나를 stages로 바꿔 읽는다.
  const stagesOf = (a) => {
    let list = Array.isArray(a.stages) ? a.stages : (a.stage && a.stage !== "관심" ? [a.stage] : []);
    list = STAGES.filter((s) => s !== "관심" && list.includes(s));   // STAGES 순서로 정렬, 모르는 값은 버림
    return list;
  };
  const topStage = (list) => (list.length ? list[list.length - 1] : "관심");
  const applicationsAll = () => read("applications", []).filter((a) => a && Number.isInteger(a.company_id))
    .map((a) => { const stages = stagesOf(a); return { id: a.id, company_id: a.company_id, stages, stage: topStage(stages), memo: str(a.memo) }; });

  function addCompany(fields) {
    const company = cleanCompany(fields);
    if (!company) throw new ApiError(400, "기업명이 비어 있습니다.");
    const items = companiesAll();
    company.id = nextId(items);
    items.push(company);
    write("companies", items);
    const apps = applicationsAll();
    // stages(또는 stage)를 주면 그 단계들로(지원 기록), 안 주면 지원 전(공고 정리 메모)으로 만든다
    const stages = stagesOf({ stages: fields.stages, stage: fields.stage });
    apps.push({ id: nextId(apps), company_id: company.id, stages, stage: topStage(stages), memo: "" });
    write("applications", apps);
    return company;
  }
  function updateCompany(id, fields) {
    const items = companiesAll();
    const index = items.findIndex((c) => c.id === id);
    if (index < 0) throw new ApiError(404, "그런 기업이 없습니다.");
    const allowed = ["name", "industry", "roles", "location", "url", "deadline", "analysis", "interest",
      "liked", "duties", "preferred", "required", "fit", "job_type", "applied_at", "next_date", "next_label", "memo"];
    const merged = Object.assign({}, items[index]);
    for (const key of allowed) if (key in fields) merged[key] = fields[key];
    const cleaned = cleanCompany(merged);
    if (!cleaned) throw new ApiError(400, "기업명이 비어 있습니다.");
    cleaned.id = id;
    items[index] = cleaned;
    write("companies", items);
    return cleaned;
  }
  function removeCompany(id) {
    const items = companiesAll();
    if (!items.some((c) => c.id === id)) throw new ApiError(404, "그런 기업이 없습니다.");
    write("companies", items.filter((c) => c.id !== id));
    write("applications", applicationsAll().filter((a) => a.company_id !== id));
    const lists = read("checklists", {});
    delete lists[id];
    write("checklists", lists);
  }
  // 단계를 여러 개 한꺼번에 정한다(중복 선택). 지원한 곳은 최소 한 단계는 있어야 한다.
  function setStages(id, stages) {
    if (!Array.isArray(stages) || stages.some((s) => !STAGES.includes(s))) throw new ApiError(400, `단계는 ${STAGES.join(", ")} 중에서 고릅니다.`);
    const apps = applicationsAll();
    const app = apps.find((a) => a.id === id);
    if (!app) throw new ApiError(404, "그런 지원이 없습니다.");
    const next = stagesOf({ stages });
    if (!next.length) throw new ApiError(400, "단계를 하나 이상 골라 주세요.");
    app.stages = next; app.stage = topStage(next);
    write("applications", apps);
    return app;
  }
  // 단계 하나로 바꾸기(옛 방식). 그 단계만 남긴다.
  function setStage(id, stage) {
    if (!STAGES.includes(stage)) throw new ApiError(400, `단계는 ${STAGES.join(", ")} 중 하나입니다.`);
    return setStages(id, [stage]);
  }

  // 붙여넣은 공고 글에서 회사명·공고명·직무·담당 업무·자격 요건·마감일·URL을 뽑는다. 뽑히는 것만 뽑고 나머지는 비운다.
  // 읽는 형식: (1) "회사명:", "공고명:", "마감:" 이름표  (2) 링커리어식 "[회사] 제목 [모집분야] ... [담당업무] ..." 대괄호 구역  (3) 첫 줄들.
  const URL_RE = /https?:\/\/[^\s]+/;
  const LABEL_NAME = /^(?:회사명|기업명|기업|회사)\s*[:：]\s*(.+)/;
  const LABEL_TITLE = /^(?:공고명|채용명|제목|포지션|직무)\s*[:：]\s*(.+)/;
  const LABEL_DEADLINE = /^(?:마감일?|접수마감|지원마감)\s*[:：]?\s*(.+)/;
  const DATE_FULL = /(20\d\d)[.\-/](\d{1,2})[.\-/](\d{1,2})/;
  const DATE_MD = /(\d{1,2})\s*(?:월|[.\-/])\s*(\d{1,2})\s*일?/;
  const SITE_WORDS = /링커리어|사람인|잡코리아|인크루트|원티드|커리어넷|채용\s*사이트|대학생\s*대외활동/;
  const SKIP_TAG = /^(?:단독|속보|채용|공고|모집|마감임박|상시|신입|인턴|경력|new|hot|d-\d+)$/i;
  const EMPLOYMENT = /신입|인턴|경력|정규직|계약직/g;
  const BULLET = /(^|[\s)\]])[-•·▪■●◆▶](?!>)\s*(?=\S)/g;
  // 대괄호 이름 → 구역 종류. 띄어쓰기는 지우고 비교한다.
  const SECTIONS = [
    ["roles", /^(?:모집(?:분야|부문|직무|직군|직종)|채용(?:분야|부문|직무)|지원(?:분야|직무))$/],
    ["duties", /^(?:담당업무|주요업무|업무내용|하는일)$/],
    ["required", /^(?:자격요건|지원자격|필수(?:요건|자격|조건)|응시자격)$/],
    ["preferred", /^(?:우대(?:사항|조건)?)$/],
    ["process", /^(?:전형(?:절차|과정)|채용(?:절차|프로세스)|진행절차)$/],
    ["other", /^(?:근무(?:조건|지역|지|형태)|복리후생|제출서류|접수(?:기간|방법)|지원방법|모집(?:기간|일정|인원)|급여|처우|기타|유의사항|문의|채용형태)$/],
  ];
  const sectionKind = (name) => {
    const compact = String(name).replace(/\s+/g, "");
    const hit = SECTIONS.find(([, re]) => re.test(compact));
    return hit ? hit[0] : "";
  };
  const pad = (n) => String(n).padStart(2, "0");
  function findDeadline(text, year) {
    let m = DATE_FULL.exec(text);
    if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
    m = DATE_MD.exec(text);
    if (m) {
      const mo = Number(m[1]), d = Number(m[2]);
      if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return `${year}-${pad(mo)}-${pad(d)}`;
    }
    return "";
  }
  // 마감·접수·지원기간 같은 말 바로 뒤, 또는 "~까지" 바로 앞의 날짜만 마감일로 본다(졸업 예정일 같은 날짜를 잘못 잡지 않으려고).
  function findDeadlineNear(raw, year) {
    const key = /(?:마감|접수\s*기간|지원\s*기간|모집\s*기간)/g;
    let m;
    while ((m = key.exec(raw))) {
      const got = findDeadline(raw.slice(m.index, m.index + 50), year);
      if (got) return got;
    }
    const until = /((?:20\d\d[.\-/])?\d{1,2}\s*[.\-/월]\s*\d{1,2}\s*일?)\s*(?:\([^)]*\))?\s*(?:\d{1,2}:\d{2})?\s*까지/.exec(raw);
    return until ? findDeadline(until[1], year) : "";
  }
  // 주소가 여러 개면 사이트 첫 화면(경로 없음)은 건너뛰고 공고 주소로 보이는 것을 고른다.
  function pickUrl(raw) {
    for (const found of raw.match(/https?:\/\/[^\s]+/g) || []) {
      const cleaned = found.replace(/[).,」】\]'"]+$/, "");
      try {
        const u = new URL(cleaned);
        if (u.pathname.length > 1 || u.search.length > 1) return cleaned;
      } catch (e) { /* 주소 모양이 아니면 건너뛴다 */ }
    }
    return "";
  }
  // "- 가 - 나" 처럼 글머리 기호로 이어 붙은 글을 항목으로 나눈다. 기호가 없으면 줄 단위로 나눈다.
  function splitBullets(text) {
    const t = String(text || "").trim();
    // "자금관리- SCM"처럼 글자에 붙은 기호(뒤에 공백이 있는 것)도 항목 구분으로 본다. "e-mail", "->"은 건드리지 않는다.
    const marked = t.replace(/\r?\n/g, " ")
      .replace(/([^\s-])([-•·▪■●◆▶])\s+(?=\S)/g, "$1 $2 ")
      .replace(BULLET, "$1\u0001");
    if (marked.includes("\u0001")) return marked.split("\u0001").map((s) => s.trim()).filter(Boolean);
    return t.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  }
  const asList = (items) => (items.length > 1 ? items.map((s) => "• " + s).join("\n") : items[0] || "");

  function parsePasted(text) {
    const raw = String(text || "").trim();
    if (!raw) return null;
    const year = new Date().getFullYear();
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const url = pickUrl(raw);
    let name = "", title = "", deadline = "";

    // 1) 이름표가 있는 줄
    for (const ln of lines) {
      let m;
      if (!name && (m = LABEL_NAME.exec(ln))) name = m[1].trim();
      if (!title && (m = LABEL_TITLE.exec(ln))) title = m[1].trim();
      if (!deadline && (m = LABEL_DEADLINE.exec(ln))) deadline = findDeadline(m[1], year);
    }

    // 2) 대괄호: [구역이름]은 내용 구역으로, 그 밖의 첫 [이름]은 회사명으로 본다
    const tokens = [];
    const re = /\[([^\]\n]{1,24})\]/g;
    let t;
    while ((t = re.exec(raw))) tokens.push({ name: t[1].trim(), start: t.index, end: t.index + t[0].length, kind: sectionKind(t[1]) });
    const headers = tokens.filter((x) => x.kind);
    const sections = {};
    headers.forEach((h, i) => {
      const next = headers[i + 1];
      if (!(h.kind in sections)) sections[h.kind] = raw.slice(h.end, next ? next.start : raw.length).trim();
    });
    if (!name) {
      const tag = tokens.find((x) => !x.kind && x.start < 400 && x.name.length <= 25 && !SKIP_TAG.test(x.name));
      if (tag) {
        name = tag.name;
        if (!title) {
          const after = raw.slice(tag.end);
          const stop = after.search(/\[|\r?\n/);
          title = (stop >= 0 ? after.slice(0, stop) : after).trim().slice(0, 120);
        }
      }
    }

    // 3) 그래도 없으면 사이트 안내 줄·주소 줄·이름표 줄을 뺀 첫 줄들을 제목·회사로 추정한다
    if (!title || !name) {
      const plain = lines.filter((ln) => !/^https?:\/\/\S+$/.test(ln) && !SITE_WORDS.test(ln) &&
        !ln.slice(0, 12).includes(":") && !ln.slice(0, 12).includes("："));
      if (!title && plain.length) title = plain[0];
      if (!name && plain.length > 1) name = plain[1];
    }
    if (!deadline) deadline = findDeadlineNear(raw, year);
    if (!title && !name) return null;
    name = name || title;

    // 직무: [모집분야] 항목들. 제목에 신입·인턴 같은 말이 있으면 앞에 붙인다.
    const roles = sections.roles ? splitBullets(sections.roles).map((s) => s.slice(0, 60)).slice(0, 30) : [];
    for (const kind of [...new Set(title.match(EMPLOYMENT) || [])].reverse()) {
      if (!roles.some((r) => r.includes(kind))) roles.unshift(kind);
    }
    const process = sections.process ? splitBullets(sections.process).join(" ").replace(/\s+/g, " ").slice(0, 300) : "";
    const analysis = [title && title !== name ? title : "", process ? "전형 절차: " + process : ""].filter(Boolean).join("\n");
    return {
      name, title, url, deadline, analysis, roles,
      duties: sections.duties ? asList(splitBullets(sections.duties)).slice(0, 1500) : "",
      required: sections.required ? asList(splitBullets(sections.required)).slice(0, 1500) : "",
      preferred: sections.preferred ? asList(splitBullets(sections.preferred)).slice(0, 1500) : "",
    };
  }
  function addPasted(text) {
    const parsed = parsePasted(text);
    if (!parsed) {
      if (URL_RE.test(String(text || ""))) {
        throw new ApiError(400, "링크만으로는 공고 내용을 읽을 수 없습니다. 공고 페이지의 글을 복사해 붙여넣어 주세요.");
      }
      throw new ApiError(400, "공고에서 회사명이나 제목을 찾지 못했습니다. 붙여넣은 내용을 확인하세요.");
    }
    const roles = parsed.roles.length ? parsed.roles : (parsed.title && parsed.title !== parsed.name ? [parsed.title] : []);
    const company = addCompany({
      name: parsed.name, roles, url: parsed.url, deadline: parsed.deadline, analysis: parsed.analysis,
      duties: parsed.duties, required: parsed.required, preferred: parsed.preferred,
    });
    return { company, parsed };
  }

  // ---- 영어 표현 ----
  function cleanExpr(row) {
    if (!row || typeof row !== "object") return null;
    const term = str(row.term);
    if (!term) return null;
    const count = (v) => Math.max(0, parseInt(v, 10) || 0);
    return {
      id: row.id, term, meaning: str(row.meaning), situation: str(row.situation),
      example: str(row.example), source: str(row.source),
      category: EXPR_CATEGORIES.includes(row.category) ? row.category : DEFAULT_EXPR_CATEGORY,
      created: str(row.created) || today(),
      review_count: count(row.review_count), wrong_count: count(row.wrong_count),
      last_reviewed: str(row.last_reviewed),
    };
  }
  const exprAll = () => read("expressions", []).map(cleanExpr).filter(Boolean);
  function listExpr(search, category) {
    let items = exprAll();
    if (EXPR_CATEGORIES.includes(category)) items = items.filter((e) => e.category === category);
    const q = str(search).toLowerCase();
    if (q) items = items.filter((e) => [e.term, e.meaning, e.situation, e.example, e.source].join(" ").toLowerCase().includes(q));
    return { expressions: items.sort((a, b) => b.id - a.id), categories: EXPR_CATEGORIES.slice() };
  }
  function addExpr(b) {
    const item = cleanExpr({ term: b.term, meaning: b.meaning, example: b.example, source: b.source,
      category: b.category, situation: b.situation });
    if (!item) throw new ApiError(400, "저장할 영어 표현이 비어 있습니다.");
    const items = exprAll();
    item.id = nextId(items);
    items.push(item);
    write("expressions", items);
    return item;
  }
  function updateExpr(id, f) {
    const items = exprAll();
    const index = items.findIndex((e) => e.id === id);
    if (index < 0) throw new ApiError(404, "그 표현이 없습니다.");
    const merged = Object.assign({}, items[index]);
    for (const key of ["term", "meaning", "situation", "example", "source", "category"]) if (key in f) merged[key] = f[key];
    const cleaned = cleanExpr(merged);
    if (!cleaned) throw new ApiError(400, "영어 표현이 비어 있습니다.");
    cleaned.id = id;
    items[index] = cleaned;
    write("expressions", items);
    return cleaned;
  }
  function reviewExpr(id, correct) {
    const items = exprAll();
    const item = items.find((e) => e.id === id);
    if (!item) throw new ApiError(404, "그 표현이 없습니다.");
    item.review_count += 1;
    if (!correct) item.wrong_count += 1;
    item.last_reviewed = today();
    write("expressions", items);
    return item;
  }
  function removeExpr(id) {
    const items = exprAll();
    if (!items.some((e) => e.id === id)) throw new ApiError(404, "그 표현이 없습니다.");
    write("expressions", items.filter((e) => e.id !== id));
    return { ok: true };
  }

  // ---- 주소 → 처리 ----
  function handle(method, parts, query, body) {
    if (parts[0] !== "api") throw new ApiError(404, "없는 주소입니다.");
    const [, a, b, c] = parts;
    const id = /^\d+$/.test(b || "") ? Number(b) : null;

    if (method === "GET") {
      if (a === "brand") return { name: "내일", tagline: "일정·지원 현황·면접 영어를 한곳에서 챙기는 취업 준비 올인원", accent: "#539AF8" };
      if (a === "categories") return { categories: CATEGORIES };
      if (a === "todos") return { todos: todosAll() };
      if (a === "career") return { companies: companiesAll(), applications: applicationsAll(), stages: STAGES.slice() };
      if (a === "expressions") return listExpr(query.get("q"), query.get("category"));
    }
    if (method === "POST") {
      if (a === "todos" && !b) return addTodo(body);
      if (a === "todos" && b === "undo") return undoTodo();
      if (a === "todos" && id && !c) return updateTodo(id, body);
      if (a === "todos" && id && c === "status") return setTodoStatus(id, body.status);
      if (a === "todos" && id && c === "category") return updateTodo(id, { category: body.category });
      if (a === "todos" && id && c === "priority") return updateTodo(id, { priority: body.priority });
      if (a === "todos" && id && c === "reorder") {
        const before = Number.isInteger(body.before) ? body.before : (/^\d+$/.test(String(body.before || "")) ? Number(body.before) : null);
        return reorderTodo(id, before);
      }
      if (a === "companies" && !b) return addCompany(body);
      if (a === "companies" && id) return updateCompany(id, body);
      if (a === "applications" && id && c === "stage") return setStage(id, body.stage);
      if (a === "applications" && id && c === "stages") return setStages(id, body.stages);
      if (a === "career" && b === "paste") return addPasted(body.text);
      if (a === "expressions" && !b) return addExpr(body);
      if (a === "expressions" && id && c === "review") return reviewExpr(id, !!body.correct);
      if (a === "expressions" && id && !c) return updateExpr(id, body);
    }
    if (method === "DELETE") {
      if (a === "todos" && id) { removeTodo(id); return { ok: true }; }
      if (a === "companies" && id) { removeCompany(id); return { ok: true }; }
      if (a === "expressions" && id) return removeExpr(id);
    }
    throw new ApiError(404, "없는 주소입니다.");
  }

  // 화면 코드가 부르는 함수. 서버 호출처럼 Promise를 돌려준다.
  window.api = async function (method, path, body) {
    const url = new URL(path, "http://local");
    const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
    return handle(method, parts, url.searchParams, body || {});
  };

  // ---- 내보내기·가져오기·샘플 ----
  function sampleData() {
    const t = (title, due, o) => Object.assign({ title, due, status: "예정" }, o || {});
    const todos = [
      t("A사 서류 마감", plusDays(3), { category: "서류", priority: "높음" }),
      t("자소서 1차 초안", plusDays(1), { end: plusDays(2), category: "서류", content: "지원 동기, 직무 경험 중심으로" }),
      t("인적성 모의고사", plusDays(5), { category: "시험" }),
      t("B사 1차 면접", plusDays(8), { category: "면접", start_time: "14:00", end_time: "15:00", priority: "높음" }),
      t("포트폴리오 정리", plusDays(4), { end: plusDays(6), category: "서류" }),
      t("면접 영어 표현 5개 복습", plusDays(0), { category: "공부" }),
      t("스터디 모임", plusDays(2), { category: "일정", start_time: "19:00" }),
    ];
    const company = (id, name, o) => Object.assign({ id, name, interest: "중" }, o);
    const companies = [
      company(1, "A사", { industry: "반도체 장비", job_type: "신입", roles: ["QA 엔지니어"], deadline: plusDays(-4),
        applied_at: plusDays(-5), next_date: plusDays(3), next_label: "서류 발표", memo: "자소서 3번 문항: 품질 개선 경험 위주로 씀" }),
      company(2, "B사", { industry: "자동차 부품", job_type: "신입", roles: ["제어 SW"], deadline: plusDays(-10),
        applied_at: plusDays(-12), next_date: plusDays(8), next_label: "1차 면접", memo: "면접 14시, 온라인" }),
      company(3, "C사", { industry: "소프트웨어", job_type: "신입", roles: ["백엔드"], deadline: plusDays(14), memo: "하반기 공채 예정, 코딩테스트 있음" }),
      company(4, "D사", { industry: "전자", job_type: "인턴", roles: ["하드웨어 설계"], deadline: plusDays(21), memo: "체험형 인턴, 전환 여부 확인하기" }),
      company(5, "E사", { industry: "방산", job_type: "신입", roles: ["시스템 엔지니어"], deadline: plusDays(-20),
        applied_at: plusDays(-22), memo: "서류에서 탈락. 다음 공채 때 다시" }),
    ];
    // A: 지원만 함 / B: 지원 + 서류 합격 / C·D: 아직 지원 전 / E: 지원했으나 불합격
    const stageMap = { 1: ["지원완료"], 2: ["지원완료", "서류합격"], 3: [], 4: [], 5: ["지원완료", "불합격"] };
    const applications = companies.map((c, i) => ({ id: i + 1, company_id: c.id, stages: stageMap[c.id], memo: "" }));
    return { todos, companies, applications };
  }

  window.Store = {
    KEYS, STAGES, EXPR_CATEGORIES, ApiError,
    isEmpty() {
      return !todosAll().length && !companiesAll().length && !exprAll().length;
    },
    // 내 조건: roles(관심 직무 키워드), types(채용형태: 신입·인턴·정규직·계약직), onlyMatch(맞는 공고만 보기)
    getPrefs() {
      const p = read("prefs", {});
      const list = (v) => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);
      return { roles: list(p.roles).slice(0, 20), types: list(p.types).filter((t) => PREF_TYPES.includes(t)), onlyMatch: !!p.onlyMatch };
    },
    setPrefs(p) {
      const cur = this.getPrefs();
      write("prefs", {
        roles: "roles" in p ? p.roles : cur.roles,
        types: "types" in p ? p.types : cur.types,
        onlyMatch: "onlyMatch" in p ? !!p.onlyMatch : cur.onlyMatch,
      });
    },
    PREF_TYPES,
    // 단어장 진행: known(외운 것), wrong(퀴즈에서 틀린 횟수), last(마지막 퀴즈 날짜). 키는 단어 문장 자체다.
    getDeck() {
      const d = read("deck", {});
      const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
      return { known: obj(d.known), wrong: obj(d.wrong), last: obj(d.last) };
    },
    toggleKnown(id) {
      const d = this.getDeck();
      if (d.known[id]) delete d.known[id]; else d.known[id] = true;
      write("deck", d);
      return !!d.known[id];
    },
    recordDeck(id, correct) {
      const d = this.getDeck();
      if (!correct) d.wrong[id] = (d.wrong[id] || 0) + 1;
      d.last[id] = today();
      write("deck", d);
    },
    // 체크리스트: { 기업번호: [{text, done}] }
    getChecklists() { return read("checklists", {}); },
    setChecklists(value) { write("checklists", value); },
    exportAll() {
      const data = { app: "naeil", version: 1, exported: new Date().toISOString() };
      for (const key of KEYS) data[key] = read(key, OBJECT_KEYS.includes(key) ? {} : []);
      return data;
    },
    importAll(data) {
      if (!data || typeof data !== "object" || data.app !== "naeil") {
        throw new ApiError(400, "내일에서 내보낸 파일이 아닙니다.");
      }
      for (const key of KEYS) {
        if (key in data) write(key, data[key]);
      }
      write("todos_undo", null);
    },
    loadSample() {
      const s = sampleData();
      write("todos", s.todos.map((x, i) => Object.assign(cleanTodo(x), { id: i + 1 })));
      write("companies", s.companies);
      write("applications", s.applications);
      write("checklists", {});
      write("todos_undo", null);
    },
    clearAll() {
      // "ai", "profile"은 예전 버전(AI 기능)에서 남았을 수 있는 키·이력서 요약이다. 함께 지운다.
      for (const key of KEYS.concat(["todos_undo", "ai", "profile"])) {
        delete memory[key];
        try { localStorage.removeItem(PREFIX + key); } catch (e) { /* 무시 */ }
      }
    },
  };
})();
