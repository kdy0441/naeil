// 영어 단어장. 취업 준비에 자주 쓰는 표현과 단어를 분류별로 모았다. 내용은 고정이고, 진행(외웠어요)만 브라우저에 저장된다.
// 각 줄: [영어, 한국어 뜻, 영어 예문]. 영어 문장 자체가 번호(id) 역할을 하므로 같은 문장을 두 번 넣지 않는다.

const DECK_CATEGORIES = [
  { id: "interview", label: "면접 질문·답변" },
  { id: "resume", label: "이력서·자소서" },
  { id: "words", label: "취업 필수 단어" },
  { id: "email", label: "이메일" },
  { id: "work", label: "업무·회의" },
  { id: "daily", label: "일상 회화" },
];

const DECK_DATA = {
  interview: [
    ["Tell me about yourself.", "자기소개를 해 주세요.", "I'm a recent graduate who enjoys solving practical problems."],
    ["What made you apply for this position?", "이 직무에 지원한 이유가 무엇인가요?", "I was drawn to this role because it matches my project experience."],
    ["What are your strengths?", "당신의 강점은 무엇인가요?", "I'm good at breaking a big problem into small, testable steps."],
    ["What is your biggest weakness?", "가장 큰 약점은 무엇인가요?", "I tend to over-prepare, so I now set a time limit for each task."],
    ["Where do you see yourself in five years?", "5년 뒤에 어떤 모습이길 바라나요?", "I hope to be a reliable engineer who can lead a small project."],
    ["Why should we hire you?", "왜 당신을 뽑아야 하나요?", "I learn quickly, and I take responsibility for my results."],
    ["Describe a challenge you overcame.", "극복했던 어려움을 말해 보세요.", "Our prototype kept failing, so I tested each part one by one."],
    ["How do you handle pressure?", "압박감은 어떻게 다루나요?", "I make a priority list and focus on one task at a time."],
    ["Tell me about a time you worked in a team.", "팀으로 일했던 경험을 말해 주세요.", "In a group project, I took charge of testing and shared results weekly."],
    ["How do you handle conflict?", "갈등은 어떻게 해결하나요?", "I listen to each side first, then we agree on a shared goal."],
    ["What do you know about our company?", "우리 회사에 대해 무엇을 알고 있나요?", "I read that your company is entering new markets, and that interests me."],
    ["What are your salary expectations?", "희망 연봉은 어느 정도인가요?", "I'd like to follow the company's standard range for this role."],
    ["When can you start?", "언제부터 일할 수 있나요?", "I can start within two weeks of receiving an offer."],
    ["Do you have any questions for us?", "저희에게 궁금한 점이 있나요?", "Yes. What does a typical first month look like in this role?"],
    ["I'm a quick learner.", "저는 빨리 배우는 편입니다.", "I'm a quick learner, so I can pick up new tools fast."],
    ["I take ownership of my work.", "맡은 일에 책임을 집니다.", "I take ownership of my work from design to testing."],
    ["I'm detail-oriented.", "저는 꼼꼼한 편입니다.", "I'm detail-oriented, so I always double-check my results."],
    ["I'm a team player.", "저는 협력을 잘합니다.", "I'm a team player who shares information early."],
    ["I'm eager to learn and grow.", "배우고 성장하고 싶습니다.", "I'm eager to learn and grow with a team like yours."],
    ["I can adapt quickly.", "빠르게 적응할 수 있습니다.", "I can adapt quickly to new tools and environments."],
    ["Could you repeat the question, please?", "질문을 다시 말씀해 주시겠어요?", "Sorry, could you repeat the question, please?"],
    ["Let me think for a moment.", "잠시 생각해 보겠습니다.", "That's a good question. Let me think for a moment."],
    ["I'd be glad to elaborate.", "더 자세히 설명드리겠습니다.", "If you'd like, I'd be glad to elaborate on that project."],
    ["Thank you for your time.", "시간 내 주셔서 감사합니다.", "Thank you for your time. I look forward to hearing from you."],
  ],
  resume: [
    ["be responsible for", "~을 담당하다", "I was responsible for testing the control software."],
    ["lead", "이끌다", "I led a team of four students in a course project."],
    ["develop", "개발하다", "I developed a small web app to track my schedule."],
    ["design", "설계하다", "I designed a circuit and tested it on a breadboard."],
    ["implement", "구현하다, 적용하다", "I implemented a simple controller in Python."],
    ["improve", "개선하다", "I improved the layout so users could find things faster."],
    ["collaborate with", "~와 협업하다", "I collaborated with classmates from different majors."],
    ["participate in", "~에 참여하다", "I participated in a national student competition."],
    ["analyze", "분석하다", "I analyzed the test data to find the cause of the errors."],
    ["optimize", "최적화하다", "I optimized the code to make it run faster."],
    ["manage", "관리하다", "I managed the project schedule and the team's tasks."],
    ["coordinate", "조율하다", "I coordinated meetings between team members."],
    ["achieve", "달성하다", "We achieved our goal ahead of the deadline."],
    ["be proficient in", "~에 능숙하다", "I'm proficient in Python and C."],
    ["have experience in", "~ 경험이 있다", "I have experience in building embedded systems."],
    ["be familiar with", "~에 익숙하다", "I'm familiar with Git and basic Linux commands."],
    ["hands-on experience", "실무 경험, 직접 해 본 경험", "I gained hands-on experience through a lab project."],
    ["extracurricular activities", "대외활동, 교내외 활동", "List your extracurricular activities after your education."],
    ["volunteer work", "봉사 활동", "I did volunteer work at a local community center."],
    ["major in", "~을 전공하다", "I majored in computer science."],
    ["graduate from", "~를 졸업하다", "I will graduate from university in February."],
    ["certification", "자격증", "Add any relevant certification to your résumé."],
    ["cover letter", "자기소개서", "I tailored my cover letter to each company."],
    ["reference", "추천인, 추천서", "I can provide references upon request."],
    ["work experience", "경력, 업무 경험", "Please describe your work experience briefly."],
  ],
  words: [
    ["candidate", "지원자, 후보자", "The candidate answered every question clearly."],
    ["applicant", "지원자", "There were over a hundred applicants for the position."],
    ["employer", "고용주, 회사", "The employer replied within two days."],
    ["employee", "직원", "Every new employee joins an orientation."],
    ["recruiter", "채용 담당자", "A recruiter contacted me about the role."],
    ["hiring manager", "채용 담당 관리자", "The hiring manager will make the final decision."],
    ["job opening", "채용 공고, 빈 자리", "There is a job opening in the QA team."],
    ["position", "직위, 자리", "I'm applying for the engineer position."],
    ["job description", "직무 기술서", "Read the job description carefully before you apply."],
    ["qualification", "자격 요건", "She has the right qualifications for the job."],
    ["requirement", "필수 요건", "Prior experience is not a requirement."],
    ["preferred qualifications", "우대 사항", "Knowledge of Python is a preferred qualification."],
    ["entry-level", "신입 수준의", "This is an entry-level position."],
    ["internship", "인턴십", "I'm looking for a summer internship."],
    ["full-time", "정규직, 전일제", "He is looking for a full-time job."],
    ["part-time", "시간제", "She has a part-time job at a café."],
    ["contract", "계약직, 계약", "It's a one-year contract position."],
    ["probation period", "수습 기간", "The probation period lasts three months."],
    ["salary", "연봉, 급여", "The salary is discussed after the offer."],
    ["benefits", "복리후생", "The company offers good health benefits."],
    ["bonus", "상여금", "Employees receive a bonus at the end of the year."],
    ["overtime", "초과 근무", "Overtime is paid at a higher rate."],
    ["promotion", "승진", "She earned a promotion after two years."],
    ["performance review", "인사 평가", "The performance review takes place every six months."],
    ["job offer", "채용 제안, 합격 통보", "I received a job offer yesterday."],
    ["onboarding", "입사 적응 교육", "Onboarding lasts for the first week."],
    ["colleague", "동료", "My colleagues were very helpful."],
    ["supervisor", "상사, 감독자", "My supervisor gave me clear feedback."],
    ["department", "부서", "Which department will I work in?"],
    ["deadline", "마감", "The deadline for applications is Friday."],
    ["resign", "퇴사하다", "He resigned to start his own company."],
    ["networking", "인적 교류, 인맥 쌓기", "Networking events can lead to job opportunities."],
    ["portfolio", "포트폴리오", "I attached my portfolio to the email."],
    ["skill set", "보유 역량", "Her skill set fits the role well."],
    ["responsibility", "책임, 담당 업무", "Her main responsibility is quality testing."],
    ["remote work", "원격 근무", "The team offers remote work twice a week."],
  ],
  email: [
    ["I'm writing to apply for ...", "~에 지원하려고 메일을 드립니다.", "I'm writing to apply for the engineer position."],
    ["I'm writing to follow up on ...", "~에 대해 다시 확인하려고 메일을 드립니다.", "I'm writing to follow up on my application."],
    ["Dear Hiring Manager,", "채용 담당자님께 (서두 인사)", "Dear Hiring Manager, I'd like to apply for the open position."],
    ["To whom it may concern,", "담당자님께 (받는 사람을 모를 때)", "To whom it may concern, I'm writing about the job posting."],
    ["Please find attached ...", "~을 첨부합니다.", "Please find attached my résumé and portfolio."],
    ["I've attached my résumé for your review.", "검토하실 수 있도록 이력서를 첨부했습니다.", "I've attached my résumé for your review."],
    ["Could you please confirm ...?", "~을 확인해 주시겠어요?", "Could you please confirm the interview time?"],
    ["I would appreciate it if you could ...", "~해 주시면 감사하겠습니다.", "I would appreciate it if you could send me the details."],
    ["Please let me know if you have any questions.", "궁금한 점이 있으면 알려 주세요.", "I've attached the schedule. Please let me know if you have any questions."],
    ["I look forward to hearing from you.", "좋은 소식을 기다리겠습니다.", "Thank you for your consideration. I look forward to hearing from you."],
    ["Thank you for considering my application.", "제 지원서를 검토해 주셔서 감사합니다.", "Thank you for considering my application. I'd be glad to discuss it further."],
    ["Thank you for the opportunity.", "기회를 주셔서 감사합니다.", "Thank you for the opportunity to interview yesterday."],
    ["Sorry for the late reply.", "답장이 늦어 죄송합니다.", "Sorry for the late reply. I was away last week."],
    ["I apologize for the inconvenience.", "불편을 드려 죄송합니다.", "I apologize for the inconvenience, and thank you for your patience."],
    ["I'd like to reschedule the interview.", "면접 일정을 변경하고 싶습니다.", "I'd like to reschedule the interview if possible."],
    ["Would it be possible to ...?", "~이 가능할까요?", "Would it be possible to move the meeting to Thursday?"],
    ["As we discussed, ...", "말씀드린 대로, ...", "As we discussed, I'll send the report by Monday."],
    ["for your reference", "참고하시도록", "I've included the schedule for your reference."],
    ["Thank you in advance.", "미리 감사드립니다.", "Could you send me the file? Thank you in advance."],
    ["Best regards,", "(맺음 인사) 안녕히 계십시오.", "Best regards, [Your name]"],
    ["Sincerely,", "(격식 있는 맺음 인사) 감사합니다.", "Sincerely, [Your name]"],
    ["FYI (for your information)", "참고로 알려드립니다", "FYI, the office will be closed on Monday."],
    ["ASAP (as soon as possible)", "가능한 한 빨리", "Please reply as soon as possible."],
    ["EOD (end of day)", "업무 종료 시까지, 오늘 중으로", "I'll send the file by EOD."],
    ["I'm out of the office until Monday.", "월요일까지 부재 중입니다.", "I'm out of the office until Monday and will reply when I return."],
  ],
  work: [
    ["Let's get started.", "시작하겠습니다.", "Let's get started. Today we'll cover three items."],
    ["Let's move on to the next item.", "다음 안건으로 넘어가겠습니다.", "If there are no questions, let's move on to the next item."],
    ["Could you walk me through it?", "차근차근 설명해 주시겠어요?", "Could you walk me through the process?"],
    ["Could you clarify that?", "그 부분을 좀 더 명확히 해 주시겠어요?", "Could you clarify that point about the schedule?"],
    ["I'll look into it.", "확인해 보겠습니다.", "I'll look into it and let you know."],
    ["I'll get back to you by Friday.", "금요일까지 답변드리겠습니다.", "I'll get back to you by Friday with the results."],
    ["Are you available on Tuesday?", "화요일에 시간 되세요?", "Are you available on Tuesday afternoon?"],
    ["What's the deadline?", "마감이 언제인가요?", "What's the deadline for this report?"],
    ["We're on track.", "계획대로 진행 중입니다.", "We're on track to finish by the end of the month."],
    ["We're running behind schedule.", "일정이 밀리고 있습니다.", "We're running behind schedule because of a testing issue."],
    ["I need a bit more time.", "시간이 조금 더 필요합니다.", "I need a bit more time to review the data."],
    ["Could you give me some feedback?", "피드백을 주시겠어요?", "Could you give me some feedback on my draft?"],
    ["That makes sense.", "이해됩니다. 일리가 있네요.", "That makes sense. Let's try that approach."],
    ["I see your point, but...", "말씀은 이해하지만...", "I see your point, but I'm worried about the cost."],
    ["I'd like to suggest...", "~을 제안드리고 싶습니다.", "I'd like to suggest a short test before we launch."],
    ["Let's take it offline.", "회의 후 따로 이야기합시다.", "This is a long topic, so let's take it offline."],
    ["Let me summarize.", "정리해 보겠습니다.", "Let me summarize what we decided today."],
    ["Sorry to interrupt.", "끼어들어서 죄송합니다.", "Sorry to interrupt, but I have a quick question."],
    ["Could you share your screen?", "화면을 공유해 주시겠어요?", "Could you share your screen so we can all see it?"],
    ["Can everyone hear me?", "제 목소리 잘 들리시나요?", "Can everyone hear me? I'll start in a minute."],
    ["action item", "후속 조치 사항", "We have two action items before the next meeting."],
    ["touch base", "잠깐 연락해 상황을 공유하다", "Let's touch base again next week."],
    ["take the lead", "주도하다", "Could you take the lead on this task?"],
    ["follow up", "후속 조치를 하다, 다시 연락하다", "I'll follow up with the team tomorrow."],
    ["be on the same page", "생각이 같다, 이해가 일치하다", "Let's make sure we're all on the same page."],
  ],
  daily: [
    ["How's it going?", "어떻게 지내?", "Hey, how's it going?"],
    ["Long time no see.", "오랜만이에요.", "Long time no see! How have you been?"],
    ["Nice to meet you.", "만나서 반갑습니다.", "Nice to meet you. I've heard a lot about you."],
    ["What have you been up to?", "요즘 뭐 하고 지내?", "What have you been up to lately?"],
    ["Sorry, I didn't catch that.", "죄송해요, 잘 못 들었어요.", "Sorry, I didn't catch that. Could you say it again?"],
    ["Could you speak more slowly?", "조금 천천히 말씀해 주시겠어요?", "Could you speak more slowly, please?"],
    ["How do you say ... in English?", "...를 영어로 어떻게 말하나요?", "How do you say '면접' in English?"],
    ["What does ... mean?", "...는 무슨 뜻인가요?", "What does 'probation' mean?"],
    ["I'm not sure.", "잘 모르겠어요.", "I'm not sure, but I think it starts at nine."],
    ["That sounds great.", "좋은 생각이에요.", "That sounds great. Let's do it."],
    ["No worries.", "괜찮아요, 걱정 마세요.", "Thanks for waiting. - No worries!"],
    ["It's up to you.", "네가 정해.", "I'm fine with either one. It's up to you."],
    ["Do you mind if I ...?", "~해도 괜찮을까요?", "Do you mind if I open the window?"],
    ["Could I have the check, please?", "계산서 주시겠어요?", "We're ready to go. Could I have the check, please?"],
    ["I'm just looking, thanks.", "그냥 구경 중이에요.", "Can I help you? - I'm just looking, thanks."],
    ["How much is this?", "이거 얼마예요?", "Excuse me, how much is this?"],
    ["Where can I find ...?", "...는 어디에 있나요?", "Where can I find the restroom?"],
    ["Let's grab a coffee.", "커피 한잔하자.", "Let's grab a coffee after class."],
    ["I'll be right back.", "금방 올게요.", "I'll be right back. Please wait here."],
    ["I'm running late.", "늦고 있어요.", "Sorry, I'm running late. I'll be there in ten minutes."],
    ["It's on me.", "내가 살게요.", "Put your wallet away. Dinner is on me today."],
    ["Take care.", "잘 지내요, 조심히 가요.", "It was great to see you. Take care!"],
    ["See you later.", "나중에 봐요.", "I have to go now. See you later!"],
    ["I'm so sorry about that.", "그 일은 정말 미안해요.", "I'm so sorry about that. It won't happen again."],
    ["Could you do me a favor?", "부탁 하나 들어줄래요?", "Could you do me a favor? I need a ride tomorrow."],
    ["I'm good, thanks. And you?", "잘 지내요, 고마워요. 당신은요?", "How are you? - I'm good, thanks. And you?"],
  ],
};

// 내 표현에 담을 때 쓰는 분류. 면접·일상은 그대로, 나머지는 비즈니스로 둔다.
const DECK_TO_EXPR = { interview: "interview", daily: "daily" };

let deckCache = null;
function deckAll() {
  if (!deckCache) {
    deckCache = [];
    for (const c of DECK_CATEGORIES) {
      for (const [term, meaning, example] of DECK_DATA[c.id]) {
        deckCache.push({ id: term, cat: c.id, term, meaning, example });
      }
    }
  }
  return deckCache;
}
const deckLabel = (id) => (DECK_CATEGORIES.find((c) => c.id === id) || {}).label || id;

// ---- 화면 ----

const deckView = { built: false, cat: "", query: "", hide: false, todoOnly: false };

function renderDeck() {
  const root = $("deck-box");
  if (!root) return;
  if (!deckView.built) buildDeck(root);
  paintDeckChips();
  renderDeckList();
}

function buildDeck(root) {
  deckView.built = true;

  const progress = el("div", "deck-progress"); progress.id = "deck-progress";
  root.append(progress);

  const controls = el("div", "expr-controls");
  const search = el("input"); search.id = "deck-search"; search.type = "text";
  search.placeholder = "단어·뜻·예문 검색";
  search.oninput = () => { deckView.query = search.value.trim().toLowerCase(); renderDeckList(); };
  const chips = el("div", "en-modes"); chips.id = "deck-chips";
  controls.append(search, chips);
  root.append(controls);

  const options = el("div", "deck-options");
  const option = (id, text, key) => {
    const label = el("label", "deck-option");
    const box = el("input"); box.type = "checkbox"; box.id = id;
    box.onchange = () => { deckView[key] = box.checked; renderDeckList(); };
    label.append(box, el("span", "", text));
    return label;
  };
  options.append(option("deck-hide", "뜻 가리기 (눌러서 확인)", "hide"), option("deck-todo", "안 외운 것만", "todoOnly"));
  root.append(options);

  const list = el("div", "expr-list"); list.id = "deck-list";
  root.append(list);
}

function paintDeckChips() {
  const box = $("deck-chips");
  if (!box) return;
  box.innerHTML = "";
  const chip = (id, label) => button(label, () => { deckView.cat = id; paintDeckChips(); renderDeckList(); },
    "filter-chip" + (deckView.cat === id ? " active" : ""));
  box.append(chip("", `전체 ${deckAll().length}`));
  for (const c of DECK_CATEGORIES) box.append(chip(c.id, `${c.label} ${DECK_DATA[c.id].length}`));
}

function renderDeckList() {
  const list = $("deck-list");
  if (!list) return;
  const known = Store.getDeck().known;
  const all = deckAll();

  // 진행 상황: 지금 보는 분류 기준
  const scope = deckView.cat ? all.filter((d) => d.cat === deckView.cat) : all;
  const done = scope.filter((d) => known[d.id]).length;
  const progress = $("deck-progress");
  progress.innerHTML = "";
  progress.append(barRow(deckView.cat ? deckLabel(deckView.cat) : "전체", done, scope.length, done === scope.length && scope.length ? "ok" : ""));
  progress.append(el("p", "muted small", `외운 표현 ${done} / ${scope.length}. 카드를 읽고 소리 내어 따라 말한 뒤 '외웠어요'를 눌러 보세요.`));

  let items = scope;
  if (deckView.todoOnly) items = items.filter((d) => !known[d.id]);
  if (deckView.query) {
    items = items.filter((d) => (d.term + " " + d.meaning + " " + d.example).toLowerCase().includes(deckView.query));
  }

  list.innerHTML = "";
  if (!items.length) {
    list.append(el("p", "muted small", deckView.todoOnly && !deckView.query ? "이 분류를 모두 외웠어요." : "조건에 맞는 표현이 없습니다."));
    return;
  }
  for (const d of items) list.append(deckCard(d, !!known[d.id]));
}

function deckCard(d, isKnown) {
  const card = el("div", "expr-item deck-item" + (isKnown ? " known" : ""));
  const head = el("div", "expr-head");
  head.append(el("b", "", d.term));
  const say = button("🔊", () => speak(d.term), "ghost deck-speak");
  say.title = "발음 듣기";
  head.append(say);
  card.append(head);

  const meaning = el("div", "expr-meaning deck-meaning" + (deckView.hide ? " deck-hidden" : ""), d.meaning);
  meaning.onclick = () => meaning.classList.toggle("deck-hidden");
  card.append(meaning);
  if (d.example) card.append(el("div", "expr-example muted small", "예) " + d.example));

  const actions = el("div", "actions");
  actions.append(button(isKnown ? "외웠어요 ✓" : "외웠어요", () => { Store.toggleKnown(d.id); renderDeckList(); }, isKnown ? "" : "ghost"));
  actions.append(button("내 표현에 담기", () => saveDeckToMine(d).catch(showError), "ghost"));
  card.append(actions);
  return card;
}

async function saveDeckToMine(d) {
  const mine = (await api("GET", "/api/expressions")).expressions || [];
  if (mine.some((e) => e.term.toLowerCase() === d.term.toLowerCase())) { toast("이미 내 표현에 있습니다."); return; }
  await api("POST", "/api/expressions", {
    term: d.term, meaning: d.meaning, example: d.example, category: DECK_TO_EXPR[d.cat] || "business",
  });
  toast("내 표현에 담았습니다.");
}
