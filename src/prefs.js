// 내 조건(관심 직무 키워드, 채용형태)을 저장하고, 등록한 공고가 조건에 맞는지 표시한다.
// 맞는지는 공고의 직무·제목·담당 업무·산업 글에 키워드가 들어 있는지로 판단한다(AI도 서버도 쓰지 않는다).

// 공고 하나가 내 조건과 맞는지. 조건이 없으면 null.
// full: 직무 키워드와 채용형태가 모두 맞음(한쪽만 정했으면 그쪽이 맞음), partial: 둘 다 정했는데 하나만 맞음.
function jobMatch(c) {
  const prefs = Store.getPrefs();
  if (!prefs.roles.length && !prefs.types.length) return null;
  const roleText = [(c.roles || []).join(" "), c.analysis, c.duties, c.industry].join(" ").toLowerCase();
  const typeText = [(c.roles || []).join(" "), c.analysis].join(" ");
  const roleHits = prefs.roles.filter((k) => roleText.includes(k.toLowerCase()));
  const typeHits = prefs.types.filter((t) => typeText.includes(t));
  const roleOk = !prefs.roles.length || roleHits.length > 0;
  const typeOk = !prefs.types.length || typeHits.length > 0;
  const hits = roleHits.slice(0, 3).concat(typeHits);
  const detail = hits.length ? " · " + hits.join(", ") : "";
  if (roleOk && typeOk) return { level: "full", text: "✔ 내 조건 일치" + detail, hits };
  if (prefs.roles.length && prefs.types.length && (roleHits.length || typeHits.length)) {
    return { level: "partial", text: "△ 일부 일치" + detail, hits };
  }
  return null;
}

const jobRank = (c) => { const m = jobMatch(c); return m ? (m.level === "full" ? 0 : 1) : 2; };
// 조건에 맞는 공고를 위로, 같은 단계 안에서는 마감이 가까운 순
const byMatchThenDeadline = (a, b) => (jobRank(a) - jobRank(b)) || byDeadline(a, b);

// ---- 화면 ----

let prefsBuilt = false;

function renderPrefs() {
  const box = $("pref-types");
  if (!box) return;
  const prefs = Store.getPrefs();
  if (!prefsBuilt) {
    prefsBuilt = true;
    for (const type of Store.PREF_TYPES) {
      const label = el("label", "deck-option");
      const cb = el("input"); cb.type = "checkbox"; cb.value = type;
      label.append(cb, el("span", "", type === "경력" ? "경력직" : type));
      box.append(label);
    }
    $("pref-save").onclick = () => {
      const roles = $("pref-roles").value.split(/[,\n]/).map((s) => s.trim()).filter(Boolean).slice(0, 20);
      const types = [...box.querySelectorAll("input:checked")].map((cb) => cb.value);
      Store.setPrefs({ roles, types });
      renderPrefs(); renderCompanies(); renderLiked();
      toast(roles.length || types.length ? "조건을 저장했습니다. 맞는 공고에 표시가 붙습니다." : "조건이 비어 있습니다.");
    };
    $("pref-clear").onclick = () => {
      Store.setPrefs({ roles: [], types: [], onlyMatch: false });
      renderPrefs(); renderCompanies(); renderLiked();
      toast("조건을 지웠습니다.");
    };
    $("pref-only").onchange = () => { Store.setPrefs({ onlyMatch: $("pref-only").checked }); renderCompanies(); };
  }
  $("pref-roles").value = prefs.roles.join(", ");
  for (const cb of box.querySelectorAll("input")) cb.checked = prefs.types.includes(cb.value);
  $("pref-only").checked = prefs.onlyMatch;
  const note = $("pref-note");
  if (note) {
    const matched = (S.career.companies || []).filter((c) => jobMatch(c)).length;
    note.textContent = prefs.roles.length || prefs.types.length
      ? `지금 등록된 공고 ${(S.career.companies || []).length}개 중 ${matched}개가 조건과 맞습니다.` : "조건을 저장하면 맞는 공고에 표시가 붙고 위로 올라옵니다.";
  }
}
