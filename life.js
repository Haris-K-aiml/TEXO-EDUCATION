/* TEXO – Life Score, Rewards, Placement Readiness and the Home-page journal.
 * Everything here is calculated from what the student really does in TEXO (tasks done, quizzes, focus time, roadmap steps…).
 * It never uses journal data in any score, never punishes missed days, and never claims to predict hiring. */

ICONS.life = '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>';
ICONS.ready = '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>';
NAV.splice(NAV.findIndex(n => n[0] === "reminders"), 0, ["life", "Profile", "life"], ["ready", "Placement Readiness", "ready"]);
NAV_SHORT.life = "Profile"; NAV_SHORT.ready = "Placement";

delete S.campus; S.reminders = S.reminders.filter(r => !String(r.src || "").startsWith("cam:"));   // Smart Campus was removed

/* ---------- saved data (always forced into a safe shape) ---------- */
const clampN = (v, lo, hi, d = 0) => num(v, lo, hi, d);
const cleanDay = v => ISO_DAY.test(String(v)) ? String(v) : today();
function L() {
  const l = S.life && typeof S.life === "object" ? S.life : (S.life = {});
  const a = v => Array.isArray(v) ? v : [];
  l.badges = l.badges && typeof l.badges === "object" ? Object.fromEntries(Object.entries(l.badges).filter(([k, v]) => /^[a-z_]{1,24}$/.test(k) && ISO_DAY.test(String(v)))) : {};
  l.snaps = l.snaps && typeof l.snaps === "object" ? Object.fromEntries(Object.entries(l.snaps).filter(([k, v]) => ISO_DAY.test(k) && Number.isFinite(+v)).map(([k, v]) => [k, clampN(v, 0, 100)]).slice(-120)) : {};
  delete l.mood; delete S.campus;   // the Wellness and Smart Campus pages were removed
  l.journal = a(l.journal).slice(-100).map(j => ({ d: cleanDay(j.d), t: str(j.t, 3000) }));
  l.cid = /^[a-z0-9_]{3,20}$/.test(String(l.cid)) ? l.cid : "";
  l.comm = { helpful: clampN(l.comm?.helpful, 0, 1e6), posts: clampN(l.comm?.posts, 0, 1e6) };   // copied from the community server when you open it
  delete l.money;   // the Money page was removed
  const r = l.ready = l.ready && typeof l.ready === "object" ? l.ready : {};
  r.resume = Object.fromEntries(Object.entries(r.resume || {}).filter(([k]) => RESUME_ITEMS.some(x => x[0] === k)).map(([k, v]) => [k, !!v]));
  r.soft = Object.fromEntries(Object.entries(r.soft || {}).filter(([k]) => SOFT_ITEMS.some(x => x[0] === k)).map(([k, v]) => [k, !!v]));
  r.apt = a(r.apt).slice(-30).map(x => ({ d: cleanDay(x.d), pct: clampN(x.pct, 0, 100) }));
  r.proj = clampN(r.proj, 0, 50); r.mock = clampN(r.mock, 0, 500);
  return l;
}
const RESUME_ITEMS = [["one", "Fits on one page"], ["contact", "Email, phone and LinkedIn/GitHub are present"], ["summary", "Short summary that mentions my target role"], ["skills", "Skills section matches the job I want"],
  ["proj", "At least 2 projects with what I built and the result"], ["nums", "Achievements use real numbers (e.g. 'reduced load time by 30%')"], ["clean", "No spelling mistakes; one simple font"], ["ats", "Saved as a text-based PDF (not a photo)"]];
const SOFT_ITEMS = [["speak", "Can explain a project in 2 minutes without reading"], ["intro", "Have a prepared 'Tell me about yourself' answer"], ["team", "Have a real teamwork example (STAR format)"], ["listen", "Practised answering a question I did not expect"],
  ["email", "Can write a clear professional email"], ["gd", "Have taken part in a group discussion"]];

/* ---------- scoring ---------- */
const pct = (a, b) => b > 0 ? Math.min(100, Math.round(a / b * 100)) : 0;
function lastDays(n) { const t = today(); return Array.from({ length: n }, (_, i) => addDays(t, -i)); }
function stats() {
  const days = lastDays(14), week = lastDays(7);
  const planned = S.tasks.filter(t => days.includes(t.date)), done = planned.filter(t => t.done);
  const quizzes = S.interviews.filter(i => /quiz/i.test(i.q));
  const recentQ = S.interviews.slice(-10), avgQ = recentQ.length ? recentQ.reduce((a, b) => a + b.score, 0) / recentQ.length : null;
  const g = ROADMAPS[S.profile.goal], roadDone = g ? g.steps.filter((_, i) => S.road[S.profile.goal]?.[i]).length : 0, roadAll = g ? g.steps.length : 0;
  const focus7 = week.reduce((a, d) => a + (S.activity[d] || 0), 0), activeDays = week.filter(d => S.activity[d] > 0).length;
  const ownNotes = S.notes.filter(n => n.own).length, cards = Object.values(S.decks || {}).reduce((a, d) => a + (Array.isArray(d) ? d.length : 0), 0);
  const stepsAll = Object.values(S.road || {}).reduce((a, r) => a + Object.values(r || {}).filter(Boolean).length, 0);
  const tasksDone = S.tasks.filter(t => t.done).length;
  const speaks = typeof CM === "function" ? CM().sessions.length : 0;
  const applied = typeof INT === "function" ? INT().items.filter(x => x.status !== "Saved").length : 0;
  return { planned: planned.length, done: done.length, quizzes: quizzes.length, avgQ, roadDone, roadAll, focus7, activeDays, ownNotes, cards, stepsAll, tasksDone, streak: streak(), sessions: S.focus.sessions, applied, speaks, threads: S.threads.length, interviews: S.interviews.length };
}
function readiness2() {            // Placement Readiness — an estimate, never a prediction of hiring
  const s = stats(), r = L().ready, g = ROADMAPS[S.profile.goal];
  const tech = Math.round(0.65 * pct(s.roadDone, s.roadAll) + 0.35 * Math.min(100, (s.avgQ ?? 0) + (r.proj >= 2 ? 10 : r.proj * 5)));
  const soft = Object.values(r.soft).filter(Boolean).length, comm = pct(soft, SOFT_ITEMS.length);
  const apt = r.apt.length ? Math.round(r.apt.slice(-5).reduce((a, b) => a + b.pct, 0) / Math.min(5, r.apt.length)) : 0;
  const res = pct(Object.values(r.resume).filter(Boolean).length, RESUME_ITEMS.length);
  const intv = Math.min(100, Math.round(0.6 * Math.min(100, r.mock * 20) + 0.4 * (s.avgQ ?? 0)));
  const total = Math.round(tech * .30 + comm * .15 + apt * .15 + res * .20 + intv * .20);
  const missing = g ? g.steps.map((st, i) => S.road[S.profile.goal]?.[i] ? null : st.t).filter(Boolean) : [];
  const missingSoft = SOFT_ITEMS.filter(([k]) => !r.soft[k]).map(x => x[1]), missingRes = RESUME_ITEMS.filter(([k]) => !r.resume[k]).map(x => x[1]);
  const next = [];
  if (missing[0]) next.push(`Finish the roadmap step "${missing[0]}"`);
  if (r.proj < 2) next.push("Build and finish a small project (aim for 2) and write what you did and the result");
  if (missingRes[0]) next.push(`Resume: ${missingRes[0]}`);
  if (r.apt.length < 3) next.push("Take 3 aptitude practice tests and log your scores");
  if (r.mock < 3) next.push("Do 3 mock interviews (Interview Coach quizzes or the AI) and log them");
  if (missingSoft[0]) next.push(`Communication: ${missingSoft[0]}`);
  return { total, tech, comm, apt, res, intv, missing, missingSoft, missingRes, next: next.slice(0, 5), goal: g?.title || "" };
}
function lifeScore() {
  const s = stats(), pr = readiness2();
  const academic = Math.round(s.avgQ !== null ? 0.5 * s.avgQ + 0.5 * pct(s.done, s.planned || 1) : pct(s.done, s.planned || 1));
  const technical = Math.round(0.6 * pct(s.roadDone, s.roadAll) + 0.4 * Math.min(100, s.quizzes * 10));
  const career = pr.total;
  const productivity = Math.round(0.5 * pct(s.done, s.planned || 1) + 0.5 * Math.min(100, s.focus7 / 300 * 100));
  const personal = Math.round(0.45 * Math.min(100, s.activeDays / 5 * 100) + 0.3 * Math.min(100, s.ownNotes * 20) + 0.25 * Math.min(100, s.threads * 10));
  const cats = [["Academic Performance", academic, "Quiz scores and finished study tasks (last 14 days)"], ["Technical Skills", technical, "Roadmap steps done and practice quizzes taken"],
    ["Career Readiness", career, "Your Placement Readiness estimate"], ["Productivity", productivity, "Task completion and focus time this week"], ["Personal Development", personal, "Days you studied this week, own notes, doubts asked"]];
  const total = Math.round(cats.reduce((a, c) => a + c[1], 0) / cats.length);
  return { total, cats };
}
function snapshot() { const l = L(), sc = lifeScore().total; if (l.snaps[today()] !== sc) { l.snaps[today()] = sc; save(); } }
function trend(days) { const l = L(); const now = today(), past = Object.entries(l.snaps).filter(([d]) => d <= addDays(now, -days)).pop(); return past ? lifeScore().total - past[1] : null; }

/* ---------- rewards: XP and badges come only from real activity ---------- */
function xpTotal() {
  const s = stats(), l = L();
  return l.comm.helpful * 15 + s.tasksDone * 10 + s.sessions * 15 + s.stepsAll * 20 + s.interviews * 8 + s.ownNotes * 5 + Math.min(s.threads, 30) * 2 + Math.min(s.applied, 10) * 10 + Math.min(s.speaks, 30) * 5 + l.ready.proj * 40 + l.ready.mock * 10 + Object.keys(l.badges).length * 25;
}
const levelOf = xp => { let lv = 1, need = 100, left = xp; while (left >= need) { left -= need; lv++; need = Math.round(need * 1.35); } return { lv, into: left, need }; };
const BADGES = [
  ["first", "🌱", "First Step", "Complete your first study task", s => s.tasksDone >= 1],
  ["steady", "🔥", "Consistent Learner", "Study on 7 days in a row", s => s.streak >= 7],
  ["coder", "💻", "Coding Beginner", "Finish 10 practice quizzes", s => s.quizzes >= 10],
  ["explorer", "🧭", "Knowledge Explorer", "Finish 5 roadmap steps", s => s.stepsAll >= 5],
  ["builder", "🛠️", "Project Builder", "Mark a project as completed (Placement Readiness)", () => L().ready.proj >= 1],
  ["careerready", "🎯", "Career Ready", "Finish every step of your career roadmap", s => s.roadAll > 0 && s.roadDone === s.roadAll],
  ["helper", "🤝", "Curious Mind", "Ask 10 doubts in the Doubt Solver", s => s.threads >= 10],
  ["goals", "🏆", "Goal Achiever", "Complete 30 study tasks", s => s.tasksDone >= 30],
  ["focus", "⏱️", "Deep Focus", "Finish 10 focus sessions", s => s.sessions >= 10],
  ["communityhelper", "💬", "Community Helper", "Write 3 answers other students found helpful", () => L().comm.helpful >= 3],
  ["appliedfirst", "📨", "Application Sent", "Apply to your first internship (mark it Applied in Internships)", s => s.applied >= 1],
  ["appliedfive", "📬", "Persistent Applicant", "Apply to 5 internships", s => s.applied >= 5],
  ["speaker", "🎤", "Clear Speaker", "Complete 5 speaking practice sessions (Communication)", s => s.speaks >= 5],
  ["noter", "📝", "Note Maker", "Write 5 notes of your own", s => s.ownNotes >= 5]];
function checkBadges() {
  const s = stats(), l = L(); let fresh = [];
  for (const [id, , name, , test] of BADGES) if (!l.badges[id] && test(s)) { l.badges[id] = today(); fresh.push(name); }
  if (fresh.length) { save(); toast(`🏅 New badge${fresh.length > 1 ? "s" : ""}: ${fresh.join(", ")}`); }
}
function challenges() {          // weekly / monthly — progress only counts real work; missing them costs nothing
  const w = lastDays(7), m = lastDays(30), done = ds => S.tasks.filter(t => t.done && ds.includes(t.date)).length, mins = ds => ds.reduce((a, d) => a + (S.activity[d] || 0), 0);
  return [["Week", "Finish 5 study tasks", done(w), 5], ["Week", "Study 3 hours in total", Math.round(mins(w) / 60 * 10) / 10, 3], ["Month", "Finish 20 study tasks", done(m), 20], ["Month", "Study 12 hours in total", Math.round(mins(m) / 60 * 10) / 10, 12]];
}

/* ---------- small chart helpers (plain SVG, no library) ---------- */
function lineChart(points, label) {
  if (points.length < 2) return `<p class="muted small">Your progress chart appears after you've opened this page on two different days.</p>`;
  const W = 320, H = 110, x = i => 8 + i * (W - 16) / (points.length - 1), y = v => H - 10 - v / 100 * (H - 20);
  return `<svg viewBox="0 0 ${W} ${H}" class="lchart" role="img" aria-label="${esc(label)}"><polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="${points.map((p, i) => `${x(i)},${y(p[1])}`).join(" ")}"/>${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p[1])}" r="3" fill="var(--accent)"><title>${esc(p[0])}: ${p[1]}</title></circle>`).join("")}</svg>`;
}
const barRow = (label, v, hint = "") => `<div class="lrow"><div class="lhead"><span>${esc(label)}</span><b>${v}</b></div><div class="lbar" role="progressbar" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label)}"><i style="width:${v}%"></i></div>${hint ? `<small class="muted">${esc(hint)}</small>` : ""}</div>`;
const lring = (v, label) => `<div class="lring" style="--p:${v}" role="img" aria-label="${esc(label)} ${v} out of 100"><b>${v}</b><small>/100</small></div>`;
const askBtn = (q, text) => `<button class="btn ghost sm" data-act="askAbout" data-q="${esc(q)}">✨ ${esc(text)}</button>`;

/* ---------- pages ---------- */
UI.badgesAll = false;
const PROFILE_GOAL = () => ROADMAPS[S.profile.goal]?.title || "Not chosen";
PAGES.life = () => {
  snapshot(); checkBadges();
  const p = S.profile, sc = lifeScore(), l = L(), xp = xpTotal(), lv = levelOf(xp), st = stats(), wk = trend(7), mo = trend(30);
  const earned = BADGES.filter(b => l.badges[b[0]]), locked = BADGES.filter(b => !l.badges[b[0]]);
  const who = isSchool() ? `School student · ${p.college || "school not added"} · Class ${p.semester}${p.board ? " · " + p.board : ""}` : `College student · ${p.college || "college not added"} · Semester ${p.semester}`;
  return head("Profile", esc(p.name || "You"), `<a class="btn ghost" href="#/settings">⚙ Edit in Settings</a>`)
  + `<section class="card profilecard"><span class="av big">${esc((p.name || "?").trim()[0] || "?").toUpperCase()}</span><div class="profinfo"><h3>${esc(p.name)}</h3><p class="muted">${esc(who)}</p>
      <p class="small"><b>Goal:</b> ${esc(PROFILE_GOAL())} · <b>Study time:</b> ${esc(p.hours)} h/day${l.cid ? ` · <b>Community ID:</b> @${esc(l.cid)}` : ""}</p></div>
    <div class="levelbox"><b>Level ${lv.lv}</b><div class="lbar" role="progressbar" aria-valuenow="${Math.round(lv.into / lv.need * 100)}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress to next level"><i style="width:${Math.round(lv.into / lv.need * 100)}%"></i></div><small class="muted">${xp} XP · ${lv.need - lv.into} to level ${lv.lv + 1}</small></div></section>
  <div class="stats profstats"><div><b>${st.streak}</b><small>day streak</small></div><div><b>${st.tasksDone}</b><small>tasks done</small></div><div><b>${Math.round(S.focus.minutes / 60 * 10) / 10}</b><small>focus hours</small></div><div><b>${earned.length}/${BADGES.length}</b><small>badges</small></div></div>
  <div class="grid split"><section class="card center">${lring(sc.total, "Student Life Score")}<h3>Student Life Score</h3>
      <div class="stats"><div><b>${wk === null ? "–" : (wk > 0 ? "+" : "") + wk}</b><small>vs last week</small></div><div><b>${mo === null ? "–" : (mo > 0 ? "+" : "") + mo}</b><small>vs last month</small></div></div>
      ${askBtn("Explain my Student Life Score category by category and tell me the 3 easiest things to do this week to improve it.", "Explain my score")}</section>
    <section class="card"><h3>Progress</h3>${sc.cats.map(c => barRow(c[0], c[1])).join("")}<h3>Next steps</h3><ul class="list">${improveTips(sc).map(t => `<li><span class="small">${esc(t)}</span></li>`).join("")}</ul></section></div>
  <section class="card"><h3>Badges</h3><div class="badges">${(UI.badgesAll ? BADGES : earned).map(([id, em, name, how]) => `<div class="badge ${l.badges[id] ? "got" : ""}" title="${esc(how)}"><span>${em}</span><b>${esc(name)}</b><small>${l.badges[id] ? "Earned " + esc(l.badges[id]) : esc(how)}</small></div>`).join("") || "<p class='muted small'>Your first badge is one study task away.</p>"}</div>
    ${locked.length ? `<button class="btn ghost sm" data-act="badgesAll">${UI.badgesAll ? "Show earned only" : `Show all ${BADGES.length} badges`}</button>` : ""}<p class="tiny muted">Everything here comes from real activity. Your journal is private and never counts.</p></section>`;
};
ACT.badgesAll = () => { UI.badgesAll = !UI.badgesAll; render(); };
function improveTips(sc) {
  const low = [...sc.cats].sort((a, b) => a[1] - b[1]).slice(0, 3), tips = {
    "Academic Performance": "Take a practice quiz and finish the study tasks in your Planner.", "Technical Skills": "Tick off the next step in your Career Roadmap and do one practice quiz.",
    "Career Readiness": "Open Placement Readiness and follow the first 'Next step'.", "Productivity": "Do two 25-minute focus sessions today.", "Personal Development": "Write one short note of your own or ask TEXO a doubt." };
  return low.map(c => `${c[0]} (${c[1]}): ${tips[c[0]]}`);
}
ACT.askAbout = el => { location.hash = "#/ask"; setTimeout(() => sendChat(el.dataset.q), 150); };

PAGES.ready = () => {
  const r = readiness2(), l = L().ready;
  return head("Placement Readiness", "How ready am I?", "")
  + `<div class="callout">This is an <b>estimate to help you prepare</b> — it cannot predict whether any company will hire you. It is calculated from the criteria shown below, and you can raise it by doing the next steps.</div>
  <div class="grid split"><section class="card center">${lring(r.total, "Placement Readiness")}<h3>Readiness score</h3><p class="muted small">Target: ${esc(r.goal || "pick a career goal in Settings")}</p>
    ${askBtn("Explain my placement readiness score and make me a 4-week preparation plan based on my missing skills.", "Make my 4-week plan")}</section>
  <section class="card"><h3>Breakdown</h3>${barRow("Technical skills (30%)", r.tech, "Roadmap steps for your goal + quiz results + projects")}${barRow("Communication (15%)", r.comm, "Checklist below")}${barRow("Aptitude (15%)", r.apt, "Average of your last 5 logged aptitude tests")}${barRow("Resume quality (20%)", r.res, "Checklist below")}${barRow("Interview preparation (20%)", r.intv, "Mock interviews logged + quiz average")}</section></div>
  <div class="grid g2"><section class="card"><h3>Recommended next steps</h3><ol class="list">${r.next.map(t => `<li><span class="small">${esc(t)}</span></li>`).join("") || "<li class='muted'>You've covered the main steps — keep practising.</li>"}</ol>
    <h3>Missing technical skills</h3><p class="small">${r.missing.slice(0, 6).map(esc).join(" · ") || "None — all roadmap steps done 🎉"}</p>
    <h3>Missing soft skills</h3><p class="small">${r.missingSoft.map(esc).join(" · ") || "None"}</p>
    <div class="row gap wrap"><a class="btn ghost sm" href="#/roadmap">Open roadmap</a><a class="btn ghost sm" href="#/prep">Practise interview quizzes</a></div></section>
  <section class="card"><h3>Update my profile</h3>
    <form data-submit="readyLog" class="stack"><div class="row gap wrap"><label class="field narrow">Aptitude test score %<input type="number" name="apt" min="0" max="100" placeholder="e.g. 65"></label>
      <label class="field narrow">Mock interviews done<input type="number" name="mock" min="0" max="500" value="${l.mock}"></label><label class="field narrow">Projects completed<input type="number" name="proj" min="0" max="50" value="${l.proj}"></label></div>
      <button class="btn sm">Save</button></form>
    <h3>Resume checklist</h3>${checkList("resume", RESUME_ITEMS, l.resume)}<h3>Communication checklist</h3>${checkList("soft", SOFT_ITEMS, l.soft)}
    <small class="muted">Want AI feedback on your resume? Upload it in <a href="#/prep">Interview Coach → Resume</a>.</small></section></div>`;
};
const checkList = (grp, items, val) => `<div class="stack">${items.map(([k, t]) => `<label class="chk"><input type="checkbox" data-change="lifeCheck" data-grp="${grp}" data-k="${k}" ${val[k] ? "checked" : ""}> ${esc(t)}</label>`).join("")}</div>`;
SUBMIT.readyLog = f => {
  const d = new FormData(f), r = L().ready; if (d.get("apt") !== "") r.apt.push({ d: today(), pct: clampN(d.get("apt"), 0, 100) });
  r.mock = clampN(d.get("mock"), 0, 500); r.proj = clampN(d.get("proj"), 0, 50); save(); toast("Saved ✓"); render();
};
document.addEventListener("change", e => { const t = e.target; if (t.dataset?.change === "lifeCheck") { const r = L().ready; if (r[t.dataset.grp]) { r[t.dataset.grp][t.dataset.k] = t.checked; save(); render(); } } });

/* ---------- journal (on the Home page; private — never used in any score) ---------- */
UI.jAll = false;
function journalCard() {
  const l = L(), list = l.journal.slice().reverse(), shown = UI.jAll ? list : list.slice(0, 3);
  return `<section class="card journal"><h3>📓 Journal</h3><form data-submit="journalAdd" class="stack"><textarea name="t" rows="2" maxlength="3000" required placeholder="How was your day? What did you learn? Only you can see this." aria-label="Journal entry"></textarea><div class="row gap wrap"><button class="btn sm">Save entry</button><small class="muted">🔒 Stays on this device.</small></div></form>
    ${shown.length ? `<ul class="list">${shown.map(j => `<li><span class="small"><b>${esc(j.d)}</b> — ${esc(j.t)}</span><button class="icon-btn" data-act="journalDel" data-i="${l.journal.indexOf(j)}" aria-label="Delete entry">✕</button></li>`).join("")}</ul>${list.length > 3 ? `<button class="btn ghost sm" data-act="journalMore">${UI.jAll ? "Show fewer" : `Show all ${list.length}`}</button>` : ""}` : ""}
    <p class="tiny muted">Feeling overwhelmed? Talk to someone you trust. India: Tele-MANAS 14416 (free, 24×7) · Emergency 112.</p></section>`;
}
SUBMIT.journalAdd = f => { const t = String(new FormData(f).get("t") || "").trim(); if (!t) return; L().journal.push({ d: today(), t: t.slice(0, 3000) }); save(); toast("Saved ✓"); render(); };
ACT.journalDel = el => { const l = L(); l.journal.splice(+el.dataset.i, 1); save(); render(); };
ACT.journalMore = () => { UI.jAll = !UI.jAll; render(); };

/* ---------- connections: dashboard card + AI knows your scores ---------- */
const _dash = PAGES.dashboard;
PAGES.dashboard = () => {
  const h = _dash(); if (!S.profile.name) return h;
  snapshot(); checkBadges(); const sc = lifeScore(), lv = levelOf(xpTotal());
  const card = `<a class="card lifecard" href="#/life" aria-label="Open your progress">${lring(sc.total, "Student Life Score")}<div><b>Student Life Score</b><small class="muted">Level ${lv.lv} · ${streak()}-day streak · ${Object.keys(L().badges).length}/${BADGES.length} badges</small><small>Weakest area: ${esc([...sc.cats].sort((a, b) => a[1] - b[1])[0][0])}</small></div></a>`;
  return h.includes('<div class="grid g3">') ? h.replace('<div class="grid g3">', () => card + journalCard() + '<div class="grid g3">') : h + card + journalCard();
};
const _ctx = studentContext;
studentContext = () => { try { const sc = lifeScore(), pr = readiness2(); return _ctx() + `\nProgress data (explain these kindly, never as a ranking or prediction of hiring): Student Life Score ${sc.total}/100 (${sc.cats.map(c => `${c[0]} ${c[1]}`).join(", ")}). Placement readiness estimate ${pr.total}/100; missing: ${pr.missing.slice(0, 3).join(", ") || "none"}.`; } catch { return _ctx(); } };

if (typeof render === "function" && $("#main")) render();   /* the pages above are registered after the first paint */
