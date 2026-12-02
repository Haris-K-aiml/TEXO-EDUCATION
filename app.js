/* TEXO – app logic (state, pages, actions) */

/* ---------- helpers ---------- */
const STORE = "texo_v1";
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = () => iso(new Date());
const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
const fmtDay = s => new Date(s + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

function defaults() {
  const providers = {};
  for (const id in PROVIDERS) providers[id] = { key: "", model: PROVIDERS[id].model };
  return {
    profile: { name: "", goal: "web", hours: 3, college: "", semester: "3", level: "college", board: "", stream: "" },
    subjects: [], tasks: [], road: {}, notes: SEED_NOTES.map(n => ({ ...n })),
    threads: [], activeThread: null, mcqExtra: {}, interviews: [], activity: {}, focus: { sessions: 0, minutes: 0 }, decks: {},
    syllabi: [], papers: [], myPapers: {}, reminders: [], firedAuto: {},
    settings: { mode: "auto", preferred: "gemini", providers, web: false, examReminders: true, dailyAt: "07:30" }
  };
}
/* A restored backup may come from someone else: force every field into a safe shape before it is ever rendered. */
const SAFE_ID = /^[a-z0-9_]{1,40}$/i, ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const num = (v, lo, hi, dflt) => { const x = Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : dflt; };
const safeId = v => SAFE_ID.test(String(v)) ? String(v) : uid();
const str = (v, max = 5000) => String(v ?? "").slice(0, max);
function validMcq(x) {
  return !!x && typeof x.q === "string" && x.q.trim() && Array.isArray(x.o) && x.o.length === 4 && x.o.every(t => typeof t === "string" && t.trim())
    && new Set(x.o.map(t => t.trim())).size === 4 && Number.isInteger(x.a) && x.a >= 0 && x.a < 4;
}
function cleanMcq(x) { return { q: String(x.q).slice(0, 300), o: x.o.map(t => String(t).slice(0, 200)), a: x.a, e: String(x.e || "").slice(0, 300) }; }
function sanitizeState(o) {
  const arr = v => Array.isArray(v) ? v : [];
  for (const k of ["tasks", "subjects", "notes", "threads", "interviews", "syllabi", "papers", "reminders", "mcqExtra_"]) if (Array.isArray(o[k])) o[k] = o[k].filter(x => x && typeof x === "object" && !Array.isArray(x));   // one bad element must not wipe everything
  o.profile.hours = num(o.profile.hours, 1, 14, 3);
  o.profile.level = o.profile.level === "school" ? "school" : "college";
  o.profile.semester = String(num(o.profile.semester, 1, o.profile.level === "school" ? 12 : 8, o.profile.level === "school" ? 10 : 3));
  if (!ROADMAPS[o.profile.goal] || (ROADMAPS[o.profile.goal].for || "college") !== o.profile.level) o.profile.goal = o.profile.level === "school" ? "explore" : "web";
  for (const k of ["name", "college", "board", "stream"]) o.profile[k] = str(o.profile[k], 80);
  o.subjects = arr(o.subjects).map(s => ({ ...s, id: safeId(s.id), name: str(s.name, 80), type: str(s.type, 40),
    exam: ISO_DAY.test(s.exam) ? s.exam : "", difficulty: num(s.difficulty, 1, 3, 2), progress: num(s.progress, 0, 100, 0),
    topics: arr(s.topics).map(t => str(t, 120)).slice(0, 60) }));
  o.tasks = arr(o.tasks).filter(t => ISO_DAY.test(t.date)).map(t => ({ ...t, id: safeId(t.id), title: str(t.title, 200),
    minutes: num(t.minutes, 0, 1440, 30), done: !!t.done, subjectId: t.subjectId && SAFE_ID.test(t.subjectId) ? t.subjectId : undefined }));
  o.notes = arr(o.notes).map(x => ({ ...x, tags: arr(x.tags).map(t => str(t, 24)).filter(Boolean).slice(0, 8), updated: num(x.updated, 0, 9e15, 0), saved: !!x.saved, own: !!x.own, id: safeId(x.id), rating: num(x.rating, 0, 5, 0), semester: String(num(x.semester, 1, 12, 1)),
    title: str(x.title, 200), subject: str(x.subject, 80), body: str(x.body, 100000), author: str(x.author, 60) }));
  o.threads = arr(o.threads).map(t => ({ ...t, id: safeId(t.id), title: str(t.title, 80), updated: num(t.updated, 0, 9e15, Date.now()),
    msgs: arr(t.msgs).filter(m => m && (m.role === "user" || m.role === "assistant")).map(m => ({ ...m, content: str(m.content, 200000),
      agent: AGENTS[m.agent] ? m.agent : undefined, via: arr(m.via).map(v => str(v, 40)) })) }));
  if (!o.threads.some(t => t.id === o.activeThread)) o.activeThread = o.threads[0]?.id || null;
  o.reminders = arr(o.reminders).filter(r => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(r.at)).map(r => ({ ...r, id: safeId(r.id),
    title: str(r.title, 120), note: str(r.note, 300), repeat: ["none", "daily", "weekly"].includes(r.repeat) ? r.repeat : "none" }));
  o.interviews = arr(o.interviews).map(i => ({ q: str(i.q, 300), score: num(i.score, 0, 100, 0), date: ISO_DAY.test(i.date) ? i.date : today() }));
  o.focus = { sessions: num(o.focus?.sessions, 0, 1e6, 0), minutes: num(o.focus?.minutes, 0, 1e8, 0) };
  if (!/^\d{2}:\d{2}$/.test(o.settings.dailyAt || "")) o.settings.dailyAt = o.settings.dailyAt ? "07:30" : "";
  if (!["auto", "council"].includes(o.settings.mode)) o.settings.mode = "auto";
  const decks = {}; for (const [k, v] of Object.entries(o.decks || {})) if (SAFE_ID.test(k)) decks[k] = arr(v).map(c => ({ q: str(c.q, 500), a: str(c.a, 2000), box: num(c.box, 1, 5, 1), due: ISO_DAY.test(c.due) ? c.due : "" }));
  o.decks = decks;
  const extra = {}; for (const k of Object.keys(MCQ_BANK)) if (Array.isArray(o.mcqExtra?.[k])) extra[k] = o.mcqExtra[k].filter(validMcq).map(cleanMcq).slice(-40);
  o.mcqExtra = extra;
  // saved syllabi, local question papers and delete tokens (a restored backup may come from someone else)
  o.syllabi = arr(o.syllabi).map(x => ({ id: safeId(x.id), file: str(x.file, 200), subject: str(x.subject, 100), semester: String(num(x.semester, 1, o.profile.level === "school" ? 12 : 8, 1)),
    pages: num(x.pages, 0, 5000, 0), text: str(x.text, 100000), date: ISO_DAY.test(x.date) ? x.date : today(), notes: str(x.notes, 200000), cheat: str(x.cheat, 100000), ocr: !!x.ocr,
    units: arr(x.units).slice(0, 14).map(u => ({ name: str(u.name, 40), title: str(u.title, 150), hours: num(u.hours, 0, 99, 0), topics: arr(u.topics).map(t => str(t, 120)).slice(0, 40) })),
    paperInfo: x.paperInfo && typeof x.paperInfo === "object" ? { papers: num(x.paperInfo.papers, 0, 50, 0), counts: Object.fromEntries(Object.entries(x.paperInfo.counts || {}).slice(0, 600).map(([k, v]) => [str(k, 120), num(v, 0, 50, 0)])), names: arr(x.paperInfo.names).map(t => str(t, 120)).slice(0, 10) } : null }));
  o.papers = arr(o.papers).map(p => ({ id: safeId(p.id), title: str(p.title, 120), subject: str(p.subject, 120), college: str(p.college, 120), year: str(p.year, 4), exam: str(p.exam, 40), semester: str(p.semester, 2),
    uploader: str(p.uploader, 60), size: num(p.size, 0, 2e7, 0), date: ISO_DAY.test(p.date) ? p.date : today() }));
  o.myPapers = Object.fromEntries(Object.entries(o.myPapers || {}).filter(([k, v]) => /^[a-f0-9]{32}$/.test(k) && typeof v === "string").map(([k, v]) => [k, str(v, 64)]));
  return o;
}

function load() {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(STORE));
    if (!s || !s.profile) return d;
    const out = { ...d, ...s, profile: { ...d.profile, ...s.profile }, focus: { ...d.focus, ...s.focus }, settings: { ...d.settings, ...s.settings } };
    out.settings.providers = { ...d.settings.providers, ...(s.settings?.providers || {}) };
    // older versions kept one shared chat → turn it into the first thread
    if (Array.isArray(s.chat)) {
      if (s.chat.length && !(s.threads || []).length) {
        const first = s.chat.find(m => m.role === "user");
        const id = Math.random().toString(36).slice(2, 10);
        out.threads = [{ id, title: first ? autoTitle(first.content) : "Earlier chat", created: Date.now(), updated: Date.now(), msgs: s.chat }];
        out.activeThread = id;
      }
      delete out.chat;
    }
    if (!Array.isArray(out.threads)) out.threads = [];
    // retired Gemini model names → Google's always-current alias
    const gm = out.settings.providers.gemini;
    if (gm && /^gemini-(1(\.\d)?|2\.0)(-|$)/.test(gm.model || "")) gm.model = PROVIDERS.gemini.model;
    // only free providers are supported now: drop any saved Claude / ChatGPT settings and keys
    for (const id of Object.keys(out.settings.providers)) if (!PROVIDERS[id]) delete out.settings.providers[id];
    if (!PROVIDERS[out.settings.preferred]) out.settings.preferred = "gemini";
    return sanitizeState(out);
  } catch { try { const raw = localStorage.getItem(STORE); if (raw) localStorage.setItem(STORE + "_unreadable", raw); } catch { } return d; }   // keep a copy instead of silently overwriting
}
let S = load();
const UI = {};                      // transient view state (not saved)
const save = () => { localStorage.setItem(STORE, JSON.stringify(S)); if (typeof scheduleAutoSync === "function") scheduleAutoSync(); };
/* ---------- school / college mode ---------- */
function isSchool() { return S.profile?.level === "school"; }
function termWord() { return isSchool() ? "Class" : "Semester"; }
function termShort() { return isSchool() ? "Class" : "Sem"; }
function termOptions() { return isSchool() ? [6, 7, 8, 9, 10, 11, 12] : [1, 2, 3, 4, 5, 6, 7, 8]; }
function careersFor(level) { return Object.keys(ROADMAPS).filter(k => (ROADMAPS[k].for || "college") === level); }
function defaultGoal(level) { return level === "school" ? "explore" : "web"; }
function quizRoles() { return isSchool() ? SCHOOL_ORDER : MCQ_ORDER; }
function defaultQuizRole() { if (isSchool()) return "s_maths"; const g = S.profile.goal; return MCQ_BANK[g] && !MCQ_BANK[g].school ? g : "swe"; }
function validRole(r) { return quizRoles().includes(r) ? r : defaultQuizRole(); }
function classBand() { const c = +S.profile.semester; return c <= 8 ? "6-8" : c <= 10 ? "9-10" : "11-12"; }
function studentDesc() {
  const p = S.profile;
  return isSchool() ? `Class ${p.semester} school student${p.board ? ` (${p.board})` : ""}${p.stream && +p.semester >= 11 && !/^Not/.test(p.stream) ? `, ${p.stream}` : ""}` : `semester ${p.semester} college student`;
}
function examTypes() { return isSchool() ? ["Unit test", "Quarterly", "Half-yearly", "Annual", "Board exam (Class 10 / 12)", "Model / pre-board", "Entrance (JEE / NEET / other)", "Olympiad / competition"] : EXAM_TYPES; }
function navLabel(id, label) { return id === "prep" && isSchool() ? "Practice Quiz" : label; }
function navShort(id, label) { return id === "prep" && isSchool() ? "Quiz" : (NAV_SHORT[id] || label); }
function applyLevelDefaults() {                    // starter notes follow the student's level while they have no notes of their own
  if (!S.notes.some(n => n.own)) S.notes = (isSchool() ? SEED_NOTES_SCHOOL : SEED_NOTES).map(n => ({ ...n }));
  UI.mcqRole = null; UI.goal = null; UI.quiz = null; UI.allCareers = false;
}
let listSig = "";
function refreshLists() {                          // fills the College and Board autocomplete lists
  const get = id => document.getElementById?.(id);
  const lib = (typeof libraryPapers === "function" ? libraryPapers() : []).map(p => p.college).filter(Boolean);
  const colleges = [...new Set([...COLLEGES.filter(c => !/^Other college/.test(c)), isSchool() ? "" : S.profile.college, ...lib].filter(Boolean))];
  const boards = [...new Set([...BOARDS, ...lib])];
  const sig = colleges.length + "|" + boards.length; if (sig === listSig || !get("collegeList")) return; listSig = sig;
  get("collegeList").innerHTML = colleges.map(c => `<option value="${esc(c)}">`).join("");
  get("boardList").innerHTML = boards.map(c => `<option value="${esc(c)}">`).join("");
}
function applyTheme() { const t = S.settings?.theme || "auto"; if (t === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t; }

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("show"), 2800);
}

/* minimal, safe markdown (escapes first) */
function md(src) {
  const inline = s => s.split(/(`[^`]+`)/).map((part, i) => i % 2 ? `<code>${part.slice(1, -1)}</code>` : rich(part)).join("");
  const rich = s => s
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\((https?:\/\/(?:[^()\s]|\([^()\s]*\))+)\)/g, (_, label, url) => { let host = ""; try { host = new URL(url.replace(/&amp;/g, "&")).hostname.replace(/^www\./, ""); } catch { return label; } return `<a class="link" href="${url}" target="_blank" rel="noopener noreferrer nofollow">${label}</a> <span class="linkhost">(${host})</span>`; })
    .replace(/(^|[\s(])_([^_]+)_(?=[\s.,)!?:]|$)/g, "$1<em>$2</em>");
  return String(src || "").split("```").map((b, i) => {
    if (i % 2) return `<pre><code>${esc(b.replace(/^\w*\n/, ""))}</code></pre>`;
    let html = "", list = null;
    const close = () => { if (list) { html += `</${list}>`; list = null; } };
    for (const raw of esc(b).split("\n")) {
      const l = raw.trim(); let m;
      if ((m = l.match(/^[-*•]\s+(.*)/))) { if (list !== "ul") { close(); html += "<ul>"; list = "ul"; } html += `<li>${inline(m[1])}</li>`; }
      else if ((m = l.match(/^\d{1,2}[.)]\s+(.*)/))) { if (list !== "ol") { close(); html += "<ol>"; list = "ol"; } html += `<li>${inline(m[1])}</li>`; }
      else if ((m = l.match(/^#{1,4}\s+(.*)/))) { close(); html += `<h4>${inline(m[1])}</h4>`; }
      else if (!l) close();
      else { close(); html += `<p>${inline(l)}</p>`; }
    }
    close(); return html;
  }).join("");
}

const ICONS = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  planner: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  roadmap: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  notes: '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>',
  ask: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  prep: '<path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/><circle cx="12" cy="8" r="4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>'
};
const icon = n => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
const NAV_MAIN = new Set(["dashboard", "planner", "notes", "ask"]);
const NAV_SHORT = { planner: "Planner", notes: "Notes", ask: "Doubts", roadmap: "Roadmap", prep: "Interview" };
const NAV = [["dashboard", "Home", "home"], ["planner", "Study Planner", "planner"], ["roadmap", "Career Roadmap", "roadmap"], ["notes", "Notes Hub", "notes"], ["ask", "Doubt Solver", "ask"], ["prep", "Interview Coach", "prep"], ["reminders", "Reminders", "bell"], ["settings", "Settings", "settings"]];
const FEATURES = [
  ["planner", "", "Study Planner", "Auto-schedule around your exams"],
  ["roadmap", "", "Career Roadmap", "Step-by-step path + scam checker"],
  ["notes", "", "Notes Hub", "Notes, syllabus PDFs, question papers"],
  ["ask", "", "Doubt Solver", "AI agent team + voice assistant"],
  ["prep", "", "Interview Coach", "Mock interviews + resume review"]
];

/* ---------- progress maths ---------- */
function logActivity(min, date = today()) { S.activity[date] = Math.max(0, (S.activity[date] || 0) + min); }
function streak() {
  let n = 0, d = today();
  if (!(S.activity[d] > 0)) d = addDays(d, -1);
  while (S.activity[d] > 0) { n++; d = addDays(d, -1); }
  return n;
}
function readiness() {
  const t = today(), from = addDays(t, -6);
  const wk = S.tasks.filter(x => x.date >= from && x.date <= t);
  const study = wk.length ? wk.filter(x => x.done).length / wk.length : null;
  const g = ROADMAPS[S.profile.goal];
  const road = g ? g.steps.filter((_, i) => S.road[S.profile.goal]?.[i]).length / g.steps.length : null;
  const iv = S.interviews.slice(-5);
  const intv = iv.length ? iv.reduce((a, b) => a + b.score, 0) / iv.length / 100 : null;
  const subj = S.subjects.length ? S.subjects.reduce((a, b) => a + b.progress, 0) / S.subjects.length / 100 : null;
  const vals = [study, road, intv, subj].filter(v => v !== null);
  return { total: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 100) : 0, study, road, intv, subj };
}
const nextStep = (goal = S.profile.goal) => ROADMAPS[goal] ? ROADMAPS[goal].steps.findIndex((_, i) => !S.road[goal]?.[i]) : -1;

/* ---------- exams & tests engine ---------- */
const EXAM_TYPES = ["End semester", "Internal / CAT", "Unit test", "Lab / practical", "Quiz / class test", "Entrance / placement test"];
const parseTopics = s => String(s || "").split(/\n|,|;/).map(x => x.replace(/^[-•*\d.)\s]+/, "").trim()).filter(x => x.length > 1).slice(0, 60);
const upcomingExams = () => { const t = today(); return S.subjects.filter(s => s.exam && s.exam >= t).sort((a, b) => a.exam.localeCompare(b.exam)); };
// study hours a student needs: ~1.5 h per topic, scaled by difficulty, reduced by how prepared they already are, + 2 h revision
function hoursNeeded(s) {
  const n = Math.max(s.topics?.length || 0, 4), f = [0, 0.7, 1, 1.4][s.difficulty] || 1;
  return Math.round((n * 1.5 * f * (1 - (s.progress / 100) * 0.8) + 2) * 2) / 2;
}
// hours the student will actually have for each exam (same weighting as the weekly planner, 80% of daily time)
function hoursAvailable() {
  const t = today(), ex = upcomingExams(), have = {};
  ex.forEach(s => have[s.id] = 0);
  if (!ex.length) return have;
  const lastDay = daysBetween(t, ex[ex.length - 1].exam);
  for (let d = 0; d < lastDay; d++) {
    const date = addDays(t, d), act = ex.filter(s => s.exam > date);
    if (!act.length) continue;
    const w = act.map(s => s.difficulty * (1.2 - s.progress / 100) / Math.sqrt(Math.max(daysBetween(date, s.exam), 1)));
    const sum = w.reduce((a, b) => a + b, 0) || 1;
    act.forEach((s, i) => have[s.id] += S.profile.hours * 0.8 * w[i] / sum);
  }
  for (const id in have) have[id] = Math.round(have[id] * 2) / 2;
  return have;
}
// day-by-day topic plan from today until the exam: learn → practice → revision → mock test
function examSchedule(s) {
  const t = today(), days = daysBetween(t, s.exam);
  if (days < 0) return [];
  if (days === 0) return [{ date: s.exam, items: ["Exam day — quick recap of formulas, definitions and diagrams"] }];
  const topics = s.topics?.length ? s.topics : ["Core concepts", "Important derivations / programs", "Problem practice", "Previous year questions"];
  const rev = days >= 4 ? 2 : days >= 2 ? 1 : 0, studyDays = days - rev, out = [];
  for (let i = 0; i < studyDays; i++) {
    let items;
    if (studyDays >= topics.length) {
      const idx = Math.min(Math.floor(i * topics.length / studyDays), topics.length - 1);
      const first = i === 0 || Math.min(Math.floor((i - 1) * topics.length / studyDays), topics.length - 1) !== idx;
      items = [`${first ? "Learn" : "Practice"}: ${topics[idx]}`];
    } else {
      const from = Math.floor(i * topics.length / studyDays), to = Math.floor((i + 1) * topics.length / studyDays);
      items = [`Learn: ${topics.slice(from, to).join(", ")}`];
    }
    out.push({ date: addDays(t, i), items });
  }
  if (rev === 2) out.push({ date: addDays(s.exam, -2), items: ["Full revision + flashcards of every topic"] }, { date: addDays(s.exam, -1), items: ["Mock test / previous year paper, then fix weak topics"] });
  if (rev === 1) out.push({ date: addDays(s.exam, -1), items: ["Revision + one previous year paper"] });
  if (studyDays <= 0 && !rev) out.push({ date: t, items: ["Cram the most-asked topics, then sleep early"] });
  out.push({ date: s.exam, items: [`${s.type || "Exam"} — all the best!`] });
  return out;
}
function prepStatus(need, have) {
  const r = need ? have / need : 1;
  return r >= 1 ? ["ok", "On track"] : r >= 0.7 ? ["warn", "Tight"] : ["bad", "Overloaded"];
}

/* ---------- smart planner ---------- */
const VERBS = ["Learn new topics —", "Practice problems —", "Revise notes —", "Past-paper drill —"];
function generatePlan() {
  const scheds = {};
  for (const s of S.subjects) if (s.exam) scheds[s.id] = Object.fromEntries(examSchedule(s).map(e => [e.date, e.items]));
  const t = today();
  S.tasks = S.tasks.filter(x => !(x.auto && !x.done && x.date >= t));
  const total = Math.round(S.profile.hours * 60);
  for (let i = 0; i < 7; i++) {
    const date = addDays(t, i), ns = nextStep();
    const doneAuto = S.tasks.filter(x => x.auto && x.done && x.date === date);   // already finished today → don't double-book
    const careerShare = ns >= 0 ? Math.max(15, Math.round(total * (isSchool() ? 0.1 : 0.2) / 15) * 15) : 0;
    const careerMin = doneAuto.some(x => x.career) ? 0 : careerShare;
    const studyMin = total - careerShare - doneAuto.filter(x => !x.career).reduce((a, x) => a + x.minutes, 0);
    const subs = S.subjects.filter(s => !s.exam || s.exam >= date);
    if (subs.length && studyMin >= 15) {
      // weight = difficulty × exam urgency × how much is left to learn
      const w = subs.map(s => s.difficulty / Math.sqrt(s.exam ? Math.max(daysBetween(date, s.exam), 1) : 30) * (1.2 - s.progress / 100));
      const blocks = Math.max(1, Math.floor(studyMin / 45));
      const blockMin = Math.round(studyMin / blocks / 5) * 5;
      const count = subs.map(() => 0);
      for (let b = 0; b < blocks; b++) {
        let best = 0, bv = -1;
        w.forEach((v, k) => { const s = v / (1 + count[k]); if (s > bv) { bv = s; best = k; } });
        count[best]++;
      }
      subs.forEach((s, k) => {
        if (!count[k]) return;
        const left = s.exam ? daysBetween(date, s.exam) : 99, plan = scheds[s.id]?.[date];
        const title = left === 0 ? `Exam day — light recap: ${s.name}`
          : plan ? `${s.name} — ${plan.join(", ")}`
          : s.topics?.length ? `${VERBS[(i + k) % VERBS.length]} ${s.name}: ${s.topics[i % s.topics.length]}`
          : left <= 3 ? `Final revision — ${s.name}` : `${VERBS[(i + k) % VERBS.length]} ${s.name}`;
        S.tasks.push({ id: uid(), title, subjectId: s.id, date, minutes: count[k] * blockMin, done: false, auto: true });
      });
    }
    if (careerMin) S.tasks.push({ id: uid(), title: `Career: ${ROADMAPS[S.profile.goal].steps[ns].t}`, date, minutes: careerMin, done: false, auto: true, career: true });
  }
  save();
}
function toggleTask(id) {
  const x = S.tasks.find(t => t.id === id); if (!x) return;
  x.done = !x.done;
  logActivity(x.done ? x.minutes : -x.minutes, x.date);
  const s = x.subjectId && S.subjects.find(s => s.id === x.subjectId);
  if (s) s.progress = Math.max(0, Math.min(100, s.progress + (x.done ? 1 : -1) * Math.max(1, Math.round(x.minutes / (s.difficulty * 10)))));
  save();
}

/* ---------- focus timer ---------- */
const T = { mode: "focus", left: 1500, run: false, h: null };
const tStr = () => `${String(Math.floor(T.left / 60)).padStart(2, "0")}:${String(T.left % 60).padStart(2, "0")}`;
function paintTimer() {
  const el = $("#timer"); if (el) el.textContent = tStr();
  const b = $("#timerBtn"); if (b) b.textContent = T.run ? "Pause" : "Start";
  const m = $("#timerMode"); if (m) m.textContent = T.mode === "focus" ? "Focus · 25 min" : "Break · 5 min";
  document.title = T.run ? `${tStr()} · TEXO Learning` : "TEXO Learning — Student Co-pilot";
}
function toggleTimer() {
  if (T.run) { clearInterval(T.h); T.run = false; }
  else { T.run = true; T.h = setInterval(() => { T.left--; if (T.left <= 0) finishTimer(); paintTimer(); }, 1000); }
  paintTimer();
}
function finishTimer() {
  clearInterval(T.h); T.run = false;
  if (T.mode === "focus") {
    S.focus.sessions++; S.focus.minutes += 25; logActivity(25); save();
    toast("Focus session complete! Take a 5-minute break."); T.mode = "break"; T.left = 300;
  } else { toast("Break over — ready for another round?"); T.mode = "focus"; T.left = 1500; }
  if (route() === "dashboard") render();
}
function resetTimer() { clearInterval(T.h); T.run = false; T.mode = "focus"; T.left = 1500; paintTimer(); }

/* ---------- voice input ---------- */
function voice(sel, btn) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return toast("Voice input isn't supported here — try Chrome or Edge.");
  const r = new SR(); r.lang = "en-IN"; r.interimResults = true;
  const el = $(sel); const before = el.value ? el.value + " " : "";
  btn.classList.add("rec");
  r.onresult = e => { el.value = before + Array.from(e.results).map(x => x[0].transcript).join(""); };
  r.onend = () => btn.classList.remove("rec");
  r.onerror = e => { btn.classList.remove("rec"); toast("Microphone: " + e.error); };
  r.start(); toast("Listening… speak now");
}

/* ---------- flashcards ---------- */
function offlineCards(note) {
  const cards = [];
  note.body.split("\n").map(l => l.trim()).filter(Boolean).forEach(l => {
    const m = l.match(/^(.{2,80}?)\s*(?::|=| – | — | - )\s*(.{3,})$/);
    if (m) cards.push({ q: m[1], a: m[2] });
    else if (l.length > 25) { const w = l.split(/\s+/); cards.push({ q: `Complete: ${w.slice(0, Math.ceil(w.length / 2)).join(" ")} …`, a: l }); }
  });
  return cards.slice(0, 12);
}
async function makeCards(id, btn) {
  const n = S.notes.find(x => x.id === id); if (!n) return;
  let cards = null, via = "on-device";
  if (connectedProviders().length) {
    btn.disabled = true; btn.textContent = "Creating…";
    try {
      const r = await orchestrate(`Create 8 exam flashcards from this note. Reply ONLY with a JSON array like [{"q":"question","a":"short answer"}].\n\n${untrusted("note", `Title: ${n.title}\nSubject: ${n.subject}\n${n.body.slice(0, 12000)}`)}`, { forceAgent: "librarian", mode: "auto", web: false });
      const j = r.text.match(/\[[\s\S]*\]/); const arr = j && JSON.parse(j[0]);
      if (Array.isArray(arr)) { cards = arr.filter(c => c && c.q && c.a).map(c => ({ q: String(c.q), a: String(c.a) })); via = "by " + r.via.join(" + "); }
    } catch (e) { console.warn(e); toast("AI unavailable — made flashcards on-device instead."); }
  }
  if (!cards || !cards.length) cards = offlineCards(n);
  if (!cards.length) { if (btn.isConnected) btn.disabled = false; return toast("Add lines like 'Term: meaning' to make flashcards."); }
  S.decks[id] = cards; save();
  if (route() === "notes") $("#notesList").innerHTML = notesList();
  openDeck(id, via);
}
const D = { id: null, i: 0, flip: false, known: 0, via: "" };
function openDeck(id, via = "saved deck") { Object.assign(D, { id, i: 0, flip: false, known: 0, via }); paintDeck(); }
let lastFocus = null;
function showModal(html, label = "Dialog") {
  const m = $("#modal"); if (!m.classList.contains("open")) lastFocus = document.activeElement;
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}" tabindex="-1">${html}</div>`; m.classList.add("open");
  const first = m.querySelector("button, a[href], input, textarea, select"); (first || m.querySelector(".sheet")).focus();
}
function trapFocus(e, box) {
  const f = [...box.querySelectorAll("button:not([disabled]), a[href], input:not([disabled]), textarea, select, summary")].filter(x => x.offsetParent !== null);
  if (!f.length) return; const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function closeModal() { const m = $("#modal"); m.classList.remove("open"); m.innerHTML = ""; D.id = null; if (lastFocus && lastFocus.isConnected) lastFocus.focus(); lastFocus = null; }
function paintDeck() {
  const cards = S.decks[D.id] || [], n = S.notes.find(x => x.id === D.id);
  if (!cards.length) return closeModal();
  const head = `<div class="row between"><div><div class="eyebrow">Flashcards</div><strong>${esc(n?.title)}</strong> <small class="muted">· made ${esc(D.via)}</small></div><button class="icon-btn" data-act="closeModal" aria-label="Close">✕</button></div>`;
  if (D.i >= cards.length) return showModal(`${head}<div class="flash result"><div class="big">${D.known}/${cards.length}</div><p>cards you knew</p></div><div class="row gap end"><button class="btn ghost" data-act="closeModal">Close</button><button class="btn" data-act="deckRestart">Study again</button></div>`);
  const c = cards[D.i];
  showModal(`${head}<div class="progress"><span style="width:${D.i / cards.length * 100}%"></span></div>
    <button class="flash ${D.flip ? "flipped" : ""}" data-act="deckFlip"><small class="muted">${D.flip ? "Answer" : "Question"} · ${D.i + 1} of ${cards.length}</small><div class="flash-text">${esc(D.flip ? c.a : c.q)}</div><small class="muted">${D.flip ? "" : "Tap to reveal"}</small></button>
    <div class="row gap end"><button class="btn ghost" data-act="deckNext" data-k="0">Study again</button><button class="btn" data-act="deckNext" data-k="1">I knew it</button></div>`);
}

/* ---------- interview & resume scoring (on-device) ---------- */
function reviewResume(r) {
  const low = r.toLowerCase(), words = r.split(/\s+/).filter(Boolean).length;
  const verbs = ["built", "developed", "designed", "led", "created", "implemented", "improved", "reduced", "increased", "launched", "managed", "analysed", "analyzed", "automated", "optimized", "optimised", "organised", "organized"];
  const nv = verbs.filter(v => low.includes(v)).length, nn = (r.match(/\d+%|\d+\+|\b\d{2,}\b/g) || []).length;
  const checks = [
    ["Contact email", /[\w.+-]+@[\w-]+\.\w+/.test(r)],
    ["Phone number", /\+?\d[\d\s-]{8,}\d/.test(r)],
    ["LinkedIn / GitHub / portfolio link", /linkedin|github|portfolio|behance|https?:\/\//.test(low)],
    ["Education section", /education|b\.?tech|b\.?e\b|degree|cgpa|gpa/.test(low)],
    ["Skills section", /skills/.test(low)],
    ["Projects section", /project/.test(low)],
    ["Experience / internships", /experience|intern/.test(low)],
    [`Action verbs — ${nv} found (aim for 5+)`, nv >= 5],
    [`Measurable results — ${nn} numbers (aim for 3+)`, nn >= 3],
    [`Length — ${words} words (one page ≈ 250–650)`, words >= 250 && words <= 650],
    ["No weak phrases (“responsible for”, “worked on”)", !/responsible for|worked on|helped with/.test(low)],
    ["No photo / date of birth / marital status", !/date of birth|\bdob\b|marital|father'?s name/.test(low)]
  ];
  return { checks, score: Math.round(checks.filter(c => c[1]).length / checks.length * 100) };
}

/* ---------- chat ---------- */
const SUGGEST = ["What should I study today?", "Explain normalisation in DBMS simply", "Make a 5-day plan for my next exam", "Which projects should I build for my goal?", "Give me a mock HR interview question", "Find notes on networks"];
const SUGGEST_SCHOOL = ["What should I study today?", "Explain photosynthesis simply", "Solve 2x + 5 = 15 step by step", "Make a 5-day plan for my next exam", "Which stream should I choose after Class 10?", "Tips to score well in board exams"];
/* ----- chat threads: each conversation is separate, with its own history and AI memory ----- */
const newThread = () => ({ id: uid(), title: "New chat", created: Date.now(), updated: Date.now(), msgs: [] });
function curThread(create = false) {
  let t = S.threads.find(x => x.id === S.activeThread);
  if (!t && create) { t = newThread(); S.threads.unshift(t); S.activeThread = t.id; }
  return t || null;
}
const chatMsgs = () => curThread()?.msgs || [];
function autoTitle(q) {
  let s = String(q).replace(/\s+/g, " ").trim().replace(/[?.!]+$/, "")
    .replace(/^(hi|hello|hey)[,!\s]+/i, "")
    .replace(/^(please\s+)?(can|could|would) you\s+(please\s+)?/i, "")
    .replace(/^(tell me|explain( to me)?|what is|what's|what are|help me( with)?)\s+/i, "");
  s = s.charAt(0).toUpperCase() + s.slice(1);
  return s.length > 44 ? s.slice(0, 42).replace(/\s+\S*$/, "") + "…" : s || "New chat";
}
const sortedThreads = () => [...S.threads].sort((a, b) => b.updated - a.updated);
function threadGroup(ts) {
  const d = daysBetween(iso(new Date(ts)), today());
  return d <= 0 ? "Today" : d === 1 ? "Yesterday" : d <= 7 ? "Previous 7 days" : d <= 30 ? "Previous 30 days" : "Older";
}
function threadList() {
  const q = (UI.tq || "").toLowerCase().trim();
  const list = sortedThreads().filter(t => !q || t.title.toLowerCase().includes(q) || t.msgs.some(m => m.content.toLowerCase().includes(q)));
  if (!S.threads.length) return `<p class="muted small pad">No chats yet. Ask your first doubt!</p>`;
  if (!list.length) return `<p class="muted small pad">No chats match “${esc(UI.tq)}”.</p>`;
  let html = "", group = "";
  for (const t of list) {
    const g = threadGroup(t.updated);
    if (g !== group) { html += `<li class="tgroup">${g}</li>`; group = g; }
    const last = t.msgs[t.msgs.length - 1];
    html += `<li class="thread ${t.id === S.activeThread ? "active" : ""}">
      <button class="tmain" data-act="openThread" data-id="${t.id}" title="${esc(t.title)}"><span class="ttitle">${UI.thinking === t.id ? "⏳ " : ""}${esc(t.title)}</span><small class="muted">${t.msgs.filter(m => m.role === "user").length} question${t.msgs.filter(m => m.role === "user").length === 1 ? "" : "s"}${last ? " · " + esc(last.content.replace(/[#*_`>]/g, "").slice(0, 34)) : ""}</small></button>
      <span class="tactions"><button class="icon-btn sm" data-act="renameThread" data-id="${t.id}" aria-label="Rename chat" title="Rename">✎</button><button class="icon-btn sm" data-act="deleteThread" data-id="${t.id}" aria-label="Delete chat" title="Delete">🗑</button></span>
    </li>`;
  }
  return html;
}
function paintThreads() { const el = $("#threadList"); if (el) el.innerHTML = threadList(); }

function chatHistory(msgs = chatMsgs()) {
  const h = [];
  for (const m of msgs.filter(m => !m.error)) {
    if (h.length && h[h.length - 1].role === m.role) h[h.length - 1].content += "\n\n" + m.content;
    else h.push({ role: m.role, content: m.content });
  }
  let last = h.slice(-8);
  while (last.length && last[0].role !== "user") last.shift();
  if (last.length && last[last.length - 1].role === "user") last.pop();
  return last;
}
function chatLog() {
  const msgs = chatMsgs(), th = curThread();
  if (!msgs.length) return `<div class="chat-empty"><div class="spark">${icon("ask")}</div><p><strong>Hi ${esc(S.profile.name.split(" ")[0] || "there")}, I'm TEXO.</strong><br><span class="muted">I lead six specialist agents and I know your exams, plan and goals. Every chat is separate — start a new one for each topic.</span></p><div class="chips center">${(isSchool() ? SUGGEST_SCHOOL : SUGGEST).map(s => `<button class="chip" data-act="suggest" data-q="${esc(s)}">${esc(s)}</button>`).join("")}</div></div>`;
  return msgs.map((m, i) => m.role === "user"
    ? `<div class="msg user"><div class="bubble">${esc(m.content).replace(/\n/g, "<br>")}</div></div>`
    : `<div class="msg bot ${m.error ? "err" : ""}"><div class="who">${m.agent ? `${AGENTS[m.agent].icon} ${AGENTS[m.agent].name}` : "TEXO"}${m.via ? ` <span class="muted">· via ${esc(m.via.join(" + "))}${m.council ? " (council)" : ""}</span>` : ""}<button class="link small" data-act="speakMsg" data-i="${i}" aria-label="Read aloud">🔊</button></div><div class="bubble md">${md(m.content)}</div></div>`
  ).join("") + (UI.thinking && UI.thinking === th?.id ? `<div class="msg bot"><div class="who">TEXO is ${S.settings.mode === "council" ? "consulting the council" : "thinking"}…</div><div class="bubble typing"><i></i><i></i><i></i></div></div>` : "");
}
function paintChat() {
  const el = $("#chatlog"); if (!el) return;
  el.innerHTML = chatLog(); el.scrollTop = el.scrollHeight;
  const tt = $("#threadTitle"); if (tt) tt.textContent = curThread()?.title || "New chat";
  paintThreads();
}
async function sendChat(text, agent = "", extra = {}) {
  text = (text || "").trim(); if (!text) return;
  if (UI.thinking) return toast("TEXO is still answering — one moment.");
  const th = curThread(true);                      // the reply always goes back to THIS thread
  if (!th.msgs.length && th.title === "New chat") th.title = autoTitle(extra.display || text);
  const history = chatHistory(th.msgs);
  th.msgs.push({ role: "user", content: extra.display || text, at: Date.now() });
  th.updated = Date.now(); UI.thinking = th.id; save(); paintChat();
  try {
    const r = await orchestrate(text, { forceAgent: agent || null, history, pdf: extra.pdf || null });
    th.msgs.push({ role: "assistant", content: r.text || "(empty reply)", agent: r.agent, via: r.via, council: !!r.council, at: Date.now() });
  } catch (e) {
    const m = e.message || "";
    const tip = /fetch|network|could not reach|failed to fetch/i.test(m) ? "Check your internet connection, then try again."
      : /limit|429|too many/i.test(m) ? "A free limit was reached — wait a bit, or connect another free AI in **Settings** so TEXO can switch automatically."
      : /key not valid|401|invalid api key/i.test(m) ? "Open **Settings → AI models**, paste a fresh key and press **Test**."
      : "Try again, or check **Settings → AI models** and press **Test** next to each AI.";
    th.msgs.push({ role: "assistant", content: `Sorry — I couldn't get an answer.\n\n${m}\n\n**What to do:** ${tip}`, error: true, at: Date.now() });
  }
  th.updated = Date.now(); UI.thinking = null; save(); paintChat();
}
function goAsk(prompt, agent = "", extra = {}) {
  UI.pending = { prompt, agent, extra, fresh: true };   // questions from other pages open their own new chat
  if (route() === "ask") render(); else location.hash = "#/ask";
}

/* ---------- small view helpers ---------- */
const ring = p => `<div class="ring" style="--p:${p}"><span>${p}<small>%</small></span></div>`;
const bar = (l, v) => `<li><span>${l}</span><span class="mbar"><i style="width:${v === null ? 0 : Math.round(v * 100)}%"></i></span><b>${v === null ? "—" : Math.round(v * 100) + "%"}</b></li>`;
const empty = (text, extra = "") => `<div class="empty"><p class="muted">${text}</p>${extra}</div>`;
const taskRow = x => `<li class="${x.done ? "done" : ""} ${x.career ? "career" : ""}"><label><input type="checkbox" data-act="toggleTask" data-id="${x.id}" ${x.done ? "checked" : ""}><span>${esc(x.title)}</span></label><span class="muted small">${x.minutes}m</span>${x.auto ? "" : `<button class="icon-btn sm" data-act="delTask" data-id="${x.id}" aria-label="Delete task">✕</button>`}</li>`;
const head = (eyebrow, title, right = "") => `<header class="page-head"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1></div>${right}</header>`;
const profileFields = p => {
  const school = p.level === "school", level = school ? "school" : "college", careers = careersFor(level);
  const goal = careers.includes(p.goal) ? p.goal : careers[0];
  const terms = school ? [6, 7, 8, 9, 10, 11, 12] : termOptions();
  return `
  <label>Name<input name="name" required value="${esc(p.name)}" placeholder="Your name"></label>
  <div class="seg levelpick" role="radiogroup" aria-label="I am a">${[["college", "🎓 College student"], ["school", "🏫 School student"]].map(([k, l]) => `<button type="button" role="radio" aria-checked="${level === k}" class="${level === k ? "active" : ""}" data-act="pickLevel" data-level="${k}">${l}</button>`).join("")}</div>
  <input type="hidden" name="level" value="${level}">
  ${school ? `<div class="row gap wrap"><label>School name<input name="college" value="${esc(p.college)}" placeholder="e.g. Government Higher Secondary School, Coimbatore"></label>
    <label class="narrow">Class<select name="semester">${terms.map(n => `<option ${String(p.semester) === String(n) ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>
    <div class="row gap wrap"><label>Board<select name="board">${BOARDS.map(b => `<option ${p.board === b ? "selected" : ""}>${esc(b)}</option>`).join("")}</select></label>
    <label>Stream (Class 11–12)<select name="stream">${STREAMS.map(s => `<option ${p.stream === s ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></label></div>`
  : `<div class="row gap"><label>College<input name="college" list="collegeList" value="${esc(p.college)}" placeholder="Start typing, e.g. Anna University" autocomplete="off"></label>
    <label class="narrow">Semester<select name="semester">${terms.map(n => `<option ${String(p.semester) === String(n) ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>`}
  <div class="row gap"><label>${school ? "Career interest" : "Career goal"}<select name="goal">${careers.map(k => `<option value="${k}" ${goal === k ? "selected" : ""}>${esc(ROADMAPS[k].title)}</option>`).join("")}</select></label>
  <label class="narrow">Hours / day<input type="number" name="hours" min="1" max="14" step="0.5" value="${p.hours}"></label></div>`;
};
const readProfile = f => {
  const d = new FormData(f), level = d.get("level") === "school" ? "school" : "college";
  const goal = careersFor(level).includes(d.get("goal")) ? d.get("goal") : defaultGoal(level);
  return { name: String(d.get("name") || "").trim(), level, college: String(d.get("college") || "").trim(), semester: String(d.get("semester") || (level === "school" ? "10" : "3")),
    board: level === "school" ? String(d.get("board") || "") : "", stream: level === "school" ? String(d.get("stream") || "") : "", goal, hours: Math.min(14, Math.max(1, +d.get("hours") || 3)) };
};

/* ---------- pages ---------- */
const PAGES = {};
const after = {};

function checklist() {
  if (S.settings.hideChecklist) return "";
  const steps = [
    [S.subjects.some(x => x.exam), "Add your next exam or test", "#/planner", "planTab:exams"],
    [S.tasks.some(x => x.auto), "Generate your study week", null, "genPlan"],
    [connectedProviders().length > 0, "Connect a free AI (optional, 2 min)", "#/settings", ""],
    [S.threads.some(t => t.msgs.length), "Ask your first doubt", "#/ask", ""]
  ];
  const done = steps.filter(x => x[0]).length;
  if (done === steps.length) return "";
  return `<section class="card checklist" aria-label="Getting started"><div class="row between"><h3>Getting started · ${done}/${steps.length}</h3><button class="link small" data-act="hideChecklist">Hide</button></div>
    <ol>${steps.map(([ok, label, href, act]) => `<li class="${ok ? "done" : ""}"><span class="tick" aria-hidden="true">${ok ? "✓" : ""}</span>${ok ? `<span>${label}</span>` : act === "genPlan" ? `<button class="link" data-act="genPlan">${label}</button>` : `<a class="link" href="${href}" ${act ? `data-act="goExams"` : ""}>${label}</a>`}<span class="sr-only">${ok ? " (done)" : ""}</span></li>`).join("")}</ol></section>`;
}

PAGES.dashboard = () => {
  if (!S.profile.name) return `<div class="setup card">
    <img class="logo-img" src="icons/logo-1024.png" alt="TEXO Learning logo" width="120" height="120"><div class="logo big">TEXO Learning</div><h1>Your study co-pilot</h1>
    <p class="muted">Plan for your exams, keep your notes in one place and get help with doubts — free.</p>
    <ol class="start-steps" aria-label="Getting started">
      <li class="now"><b>Tell us about you</b><small>Name, semester and daily study time</small></li>
      <li><b>Add your next exam</b><small>TEXO builds your study plan</small></li>
      <li><b>Ask your first doubt</b><small>Works offline; add a free AI anytime</small></li>
    </ol>
    <div id="restoreOffer"></div>
    <form class="form" data-submit="setup">${profileFields(S.profile)}
      <div class="row gap wrap"><button class="btn" value="go">Continue</button><button class="btn ghost" value="demo">Try with sample subjects</button></div></form>
    <details class="why-box"><summary>What can TEXO do?</summary>
    <ul class="why">
      <li><b>Exam planner</b> — tells you how many hours each exam needs and makes a day-by-day plan.</li>
      <li><b>Notes, syllabus & question papers</b> — upload your syllabus PDF, make flashcards, share papers with classmates.</li>
      <li><b>Doubt Solver</b> — ask by typing or voice. Works offline; connect a free AI for full answers.</li>
      <li><b>Career roadmap & interview practice</b> — free resources, mock interviews, resume check and a fake-internship checker.</li>
      <li><b>Private</b> — your data stays on this computer. No ads, no tracking, no paid plans.</li>
    </ul></details></div>`;
  const rd = readiness(), t = today(), list = S.tasks.filter(x => x.date === t);
  const exams = S.subjects.filter(s => s.exam && s.exam >= t).sort((a, b) => a.exam.localeCompare(b.exam)).slice(0, 4);
  const g = ROADMAPS[S.profile.goal], ns = nextStep(), hr = new Date().getHours();
  return `${head(fmtDay(t), `${hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening"}, ${esc(S.profile.name.split(" ")[0])}`,
    `<div class="chips"><span class="chip static">🔥 ${streak()}-day streak</span><span class="chip static">⏱ ${S.focus.minutes} focus min</span></div>`)}
  <form class="ask-bar" data-submit="quickAsk"><span class="muted">${icon("ask")}</span><input id="qa" placeholder="Ask TEXO anything — a doubt, your plan, career advice…" autocomplete="off"><button type="button" class="icon-btn" data-act="voice" data-target="#qa" aria-label="Dictate">${icon("mic")}</button><button class="btn">Ask</button><button type="button" class="btn ghost" data-act="voiceMode" title="Hands-free voice assistant">Talk</button></form>
  ${checklist()}
  <div class="launch" role="navigation" aria-label="Features">${FEATURES.map(([id, n, t, d]) => `<a href="#/${id}">${icon(NAV.find(x => x[0] === id)[2])}<strong>${id === "prep" && isSchool() ? "Practice Quiz" : t}</strong><small>${isSchool() && id === "prep" ? "Subject quizzes for your class" : isSchool() && id === "roadmap" ? "Streams, entrance exams, careers" : d}</small></a>`).join("")}</div>
  ${(() => { const r = typeof upcomingReminders === "function" ? upcomingReminders()[0] : null; return r ? `<a class="banner" href="#/reminders">${icon("bell")} <span>Next reminder: <b>${esc(r.title)}</b> · ${relTime(r.at)}</span></a>` : ""; })()}
  <div class="grid g3">
    <section class="card"><h3>Readiness</h3><div class="row gap center">${ring(rd.total)}<ul class="mini">${bar("Weekly plan", rd.study)}${bar("Subjects", rd.subj)}${bar("Career", rd.road)}${bar("Interview", rd.intv)}</ul></div></section>
    <section class="card"><h3>Focus timer</h3><div class="timer"><small id="timerMode" class="muted"></small><div id="timer">25:00</div><div class="row gap center"><button class="btn" id="timerBtn" data-act="timer">Start</button><button class="btn ghost" data-act="timerReset">Reset</button></div><small class="muted">${S.focus.sessions} sessions completed</small></div></section>
    <section class="card"><h3>Upcoming exams</h3>${exams.length ? `<ul class="list">${exams.map(s => { const d = daysBetween(t, s.exam); return `<li><span>${esc(s.name)}</span><span class="pill ${d <= 5 ? "warn" : ""}">${d === 0 ? "Today" : d + " days"}</span></li>`; }).join("")}</ul>` : empty("No exams added yet.", `<a class="btn ghost sm" href="#/planner">Add subjects</a>`)}</section>
  </div>
  <div class="grid g2">
    <section class="card"><div class="row between"><h3>Today's plan</h3><a href="#/planner" class="link">Open planner →</a></div>
      ${list.length ? `<ul class="tasks">${list.map(taskRow).join("")}</ul>` : empty("Nothing planned for today.", `<button class="btn sm" data-act="genPlan">Generate my week</button>`)}</section>
    <section class="card"><div class="row between"><h3>Career · ${esc(g.title)}</h3><a href="#/roadmap" class="link">Roadmap →</a></div>
      <div class="progress"><span style="width:${(rd.road || 0) * 100}%"></span></div>
      ${ns >= 0 ? `<div class="next"><small class="muted">Next step ${ns + 1} of ${g.steps.length}</small><strong>${esc(g.steps[ns].t)}</strong><p class="muted">${esc(g.steps[ns].d)}</p><div class="row gap wrap"><a class="btn ghost sm" href="${esc(g.steps[ns].link)}" target="_blank" rel="noopener">Free resource ↗</a><button class="btn ghost sm" data-act="askStep" data-goal="${S.profile.goal}" data-i="${ns}">Ask the mentor</button></div></div>` : `<p>🎉 Roadmap complete — time to apply for roles.</p>`}</section>
  </div>`;
};

const planTabs = () => `<div class="seg">${[["exams", "Exams & tests"], ["week", "Weekly plan"]].map(([k, l]) => `<button class="${planTab() === k ? "active" : ""}" data-act="planTab" data-tab="${k}">${l}</button>`).join("")}</div>`;
const planTab = () => UI.planTab || (S.subjects.length ? "week" : "exams");
const DIFF = ["", "Easy", "Medium", "Hard"];

function examForm(e = {}) {
  const t = today();
  return `<form class="form" data-submit="saveExam">
    ${e.id ? `<input type="hidden" name="id" value="${e.id}">` : ""}
    <div class="row gap wrap"><label>Subject<input name="name" required list="subjNames" value="${esc(e.name || "")}" placeholder="e.g. Operating Systems"></label>
      <label>Exam / test type<select name="type">${examTypes().map(x => `<option ${e.type === x ? "selected" : ""}>${x}</option>`).join("")}</select></label></div>
    <div class="row gap wrap"><label>Date<input type="date" name="exam" min="${t}" required value="${e.exam || ""}"></label>
      <label>Difficulty<select name="difficulty">${[1, 2, 3].map(n => `<option value="${n}" ${(e.difficulty || 2) === n ? "selected" : ""}>${DIFF[n]}</option>`).join("")}</select></label></div>
    <label>Portions / topics <small class="muted">— one per line or comma-separated</small><textarea name="topics" rows="5" placeholder="Process scheduling&#10;Deadlocks&#10;Paging and segmentation&#10;Virtual memory">${esc((e.topics || []).join("\n"))}</textarea></label>
    ${S.syllabi?.length ? `<button type="button" class="link small" data-act="topicsFromSyllabus">Fill topics from an uploaded syllabus</button>` : ""}
    <label>How prepared are you? <b id="confVal">${e.progress ?? 0}%</b><input type="range" name="progress" min="0" max="100" step="5" value="${e.progress ?? 0}" data-input="confRange"></label>
    <div class="row gap"><button class="btn">${e.id ? "Save changes" : "Add exam / test"}</button>${e.id ? `<button type="button" class="btn ghost" data-act="cancelEdit">Cancel</button>` : ""}</div>
    <datalist id="subjNames">${[...new Set([...S.subjects.map(s => s.name), ...S.syllabi.map(s => s.subject)])].map(n => `<option value="${esc(n)}">`).join("")}</datalist>
  </form>`;
}

function prepOutput() {
  const ex = upcomingExams(), t = today();
  if (!ex.length) return `<section class="card">${empty("Add your upcoming exams and tests — your personalised prep plan appears here.")}</section>`;
  const have = hoursAvailable();
  const rows = ex.map(s => { const need = hoursNeeded(s), h = have[s.id] || 0, d = daysBetween(t, s.exam); return { s, need, have: h, d, st: d === 0 ? ["warn", "Exam today"] : prepStatus(need, h), sched: examSchedule(s) }; });
  const future = rows.filter(r => r.d > 0);
  const totNeed = rows.reduce((a, r) => a + r.need, 0), totHave = rows.reduce((a, r) => a + r.have, 0);
  const ratio = r => r.need ? r.have / r.need : 1;
  const worst = future.length ? future.reduce((a, r) => ratio(r) < ratio(a) ? r : a, future[0]) : { need: 0, have: 0, d: 0, s: rows[0].s };
  const overall = future.length ? prepStatus(worst.need, worst.have) : ["warn", "Exam today"];   // the plan is only as healthy as its weakest exam
  // extra hours the weakest exam is missing, spread over the days left before it
  const suggest = worst.need > worst.have ? Math.min(14, Math.ceil((S.profile.hours + (worst.need - worst.have) / Math.max(worst.d, 1)) * 2) / 2) : null;
  const focus = rows.map(r => ({ r, items: r.sched.find(e => e.date === t)?.items })).filter(x => x.items);
  return `<section class="card">
      <div class="row between wrap"><div><div class="eyebrow">Your prep plan</div><h2>${ex.length} upcoming exam${ex.length > 1 ? "s" : ""} · next in ${rows[0].d === 0 ? "today" : rows[0].d + " day" + (rows[0].d > 1 ? "s" : "")}</h2></div><span class="pill ${overall[0]} lg">${overall[1]}</span></div>
      <div class="stats"><div><b>${Math.round(totNeed)} h</b><small>study needed</small></div><div><b>${Math.round(totHave)} h</b><small>you'll have at ${S.profile.hours} h/day</small></div><div><b>${rows[0].d}</b><small>days to ${esc(rows[0].s.name)}</small></div></div>
      ${suggest && suggest > S.profile.hours ? `<div class="banner warn"><b>⚠️ ${esc(worst.s.name)} needs more time — ${worst.have} h available of ${worst.need} h.</b><span>Study about <b>${suggest} h/day</b> until ${fmtDay(worst.s.exam)}, raise “how prepared” for topics you already know, or focus on its most-asked topics first.</span>${suggest > S.profile.hours ? `<button class="btn sm" data-act="setHours" data-h="${suggest}">Set ${suggest} h/day</button>` : ""}</div>` : `<div class="banner ok">✓ Your daily ${S.profile.hours} h is enough if you follow the plan.</div>`}
      <div class="row gap wrap"><button class="btn" data-act="genPlan">Add to my weekly plan</button><button class="btn ghost" data-act="aiStrategy">Get AI strategy</button><button class="btn ghost" data-act="printPlan">Print / save PDF</button></div>
    </section>
    <section class="card"><h3>Today's focus</h3>${focus.length ? `<ul class="list">${focus.map(f => `<li><div class="grow"><strong>${esc(f.r.s.name)}</strong><small class="muted">${f.items.map(esc).join(" · ")}</small></div><span class="pill">${f.r.d === 0 ? "today" : f.r.d + "d left"}</span></li>`).join("")}</ul>` : `<p class="muted small">No exam tasks scheduled for today.</p>`}</section>
    ${UI.strategy ? `<section class="card"><div class="row between"><h3>🗓️ AI exam strategy</h3><button class="link small" data-act="clearStrategy">Hide</button></div>${UI.strategy.loading ? `<p class="muted">Study Planner agent is building your strategy…</p>` : `<div class="md">${md(UI.strategy.text)}</div>`}</section>` : ""}
    ${rows.map((r, i) => `<section class="card exam">
      <div class="row between wrap"><div><div class="eyebrow">#${i + 1} · ${esc(r.s.type || "Exam")} · ${fmtDay(r.s.exam)}</div><h3>${esc(r.s.name)}</h3></div>
        <div class="row gap"><span class="pill ${r.d <= 3 ? "warn" : ""}">${r.d === 0 ? "Today" : r.d + " days left"}</span><span class="pill ${r.st[0]}">${r.st[1]}</span></div></div>
      <div class="meter"><span style="width:${Math.min(100, r.need ? r.have / r.need * 100 : 100)}%" class="${r.st[0]}"></span></div>
      <small class="muted">${r.have} h available of ${r.need} h needed · ${DIFF[r.s.difficulty]} · ${r.s.topics?.length || 0} topics · ${r.s.progress}% prepared</small>
      <details ${i === 0 ? "open" : ""}><summary>Day-by-day plan</summary>
        <ol class="dayplan">${r.sched.map(e => `<li class="${e.date === t ? "now" : ""} ${e.date === r.s.exam ? "examday" : ""}"><span>${e.date === t ? "Today" : fmtDay(e.date)}</span><div>${e.items.map(esc).join("<br>")}</div></li>`).join("")}</ol>
      </details>
      <div class="row gap wrap"><button class="btn ghost sm" data-act="editExam" data-id="${r.s.id}">Edit</button><button class="btn ghost sm" data-act="examAsk" data-id="${r.s.id}">Ask Doubt Solver</button><button class="link small danger" data-act="delSubject" data-id="${r.s.id}">Remove</button></div>
    </section>`).join("")}`;
}

PAGES.planner = () => {
  const t = today(), days = [...Array(7)].map((_, i) => addDays(t, i));
  if (planTab() === "exams") {
    const editing = UI.editExam && S.subjects.find(s => s.id === UI.editExam);
    const noDate = S.subjects.filter(s => !s.exam || s.exam < t);
    return `${head("Study Planner", "Exams & tests", planTabs())}
    <div class="grid split">
      <section class="card"><h3>${editing ? "Edit exam / test" : "Add an upcoming exam or test"}</h3>${examForm(editing || {})}
        ${noDate.length ? `<hr><h3>Subjects without an upcoming exam</h3><ul class="list">${noDate.map(s => `<li><span>${esc(s.name)}</span><button class="link small" data-act="editExam" data-id="${s.id}">Set date</button></li>`).join("")}</ul>` : ""}
      </section>
      <div class="stack">${prepOutput()}</div>
    </div>`;
  }
  return `${head("Study Planner", "Your week", `<div class="row gap wrap">${planTabs()}<button class="btn" data-act="genPlan">${S.tasks.some(x => x.auto && x.date >= t) ? "Regenerate plan" : "Generate my week"}</button></div>`)}
  <div class="grid split">
    <section class="card">
      <h3>Subjects & exams</h3>
      ${S.subjects.length ? `<ul class="list subj">${S.subjects.map(s => `<li><div class="grow"><strong>${esc(s.name)}</strong><small class="muted">${s.exam ? `${esc(s.type || "Exam")} ${fmtDay(s.exam)}` : "No exam date"} · ${DIFF[s.difficulty]} · ${s.progress}%</small><span class="mbar"><i style="width:${s.progress}%"></i></span></div><button class="icon-btn sm" data-act="delSubject" data-id="${s.id}" aria-label="Remove subject">✕</button></li>`).join("")}</ul>` : `<p class="muted small">No subjects yet.</p>`}
      <button class="btn ghost" data-act="planTab" data-tab="exams">+ Add exam or test</button>
      <hr><h3>Add a task</h3>
      <form class="form compact" data-submit="addTask"><label class="field">Task<input name="title" placeholder="e.g. Finish OS assignment" required></label><div class="row gap"><label class="field">Date<input type="date" name="date" value="${t}" min="${t}"></label><label class="field">Minutes<input type="number" name="minutes" value="30" min="5" step="5"></label></div><button class="btn ghost">Add task</button></form>
      <p class="muted small">TEXO splits your <b>${S.profile.hours} h/day</b>: 80% to subjects (weighted by difficulty, exam closeness and progress) and 20% to your career roadmap. The last 3 days before an exam become revision.</p>
    </section>
    <section class="week">${days.map(d => { const ts = S.tasks.filter(x => x.date === d), mins = ts.reduce((a, b) => a + b.minutes, 0); return `<div class="day card ${d === t ? "today" : ""}"><div class="row between"><strong>${d === t ? "Today" : fmtDay(d)}</strong><small class="muted">${(mins / 60).toFixed(1)} h</small></div>${ts.length ? `<ul class="tasks">${ts.map(taskRow).join("")}</ul>` : `<p class="muted small">Free</p>`}</div>`; }).join("")}</section>
  </div>`;
};

PAGES.roadmap = () => {
  const goal = UI.goal || S.profile.goal, g = ROADMAPS[goal], done = S.road[goal] || {};
  const n = g.steps.filter((_, i) => done[i]).length, hrs = g.steps.reduce((a, s, i) => a + (done[i] ? 0 : s.hrs), 0);
  const perDay = Math.max(S.profile.hours * (isSchool() ? 0.1 : 0.2), 0.25);
  return `${head("Career Roadmap", "Where you're heading")}
  <div class="tabs">${(UI.allCareers ? Object.keys(ROADMAPS) : [...new Set([...careersFor(S.profile.level || "college"), goal])]).map(k => [k, ROADMAPS[k]]).map(([k, r]) => `<button class="tab ${k === goal ? "active" : ""}" data-act="viewGoal" data-goal="${k}">${r.emoji} ${r.title}</button>`).join("")}</div>
  <p class="small"><button class="link" data-act="toggleAllCareers">${UI.allCareers ? "Show careers for my level only" : (isSchool() ? "Show college careers too" : "Show school careers too")}</button></p>
  <section class="card">
    <div class="row between wrap"><div><h3>${g.emoji} ${g.title}</h3><small class="muted">${n}/${g.steps.length} steps done · ~${hrs} h left · about ${Math.ceil(hrs / perDay)} days at ${perDay.toFixed(1)} h/day</small></div>
    ${goal !== S.profile.goal ? `<button class="btn" data-act="setGoal" data-goal="${goal}">Make this my goal</button>` : `<span class="pill ok">Your goal</span>`}</div>
    <div class="progress"><span style="width:${n / g.steps.length * 100}%"></span></div>
    <ol class="steps">${g.steps.map((s, i) => `<li class="${done[i] ? "done" : ""}"><button class="dot" data-act="toggleStep" data-goal="${goal}" data-i="${i}" aria-label="Mark step ${i + 1} done">${done[i] ? "✓" : i + 1}</button><div><strong>${esc(s.t)}</strong><p class="muted">${esc(s.d)}</p><div class="row gap wrap"><small class="muted">~${s.hrs} h</small><a class="link" href="${esc(s.link)}" target="_blank" rel="noopener">Free resource ↗</a><button class="link" data-act="askStep" data-goal="${goal}" data-i="${i}">Ask the mentor</button></div></div></li>`).join("")}</ol>
  </section>
  ${isSchool() ? "" : `<section class="card"><h3>🛡️ Internship & job offer scam checker</h3>
    <p class="muted small">Paste an offer letter, WhatsApp message or job post. TEXO flags common scam signs instantly, then the Career Mentor double-checks it.</p>
    <textarea id="offerIn" rows="5" placeholder="Paste the offer text here…">${esc(UI.offer || "")}</textarea>
    <div class="row gap"><button class="btn" data-act="checkOffer">Check this offer</button></div>
    ${UI.scam ? `<div class="banner ${UI.scam.level === "low" ? "ok" : "warn"}"><b>${UI.scam.level === "high" ? "⚠️ High risk" : UI.scam.level === "medium" ? "⚠️ Be careful" : "✓ No obvious scam signs"}</b>${UI.scam.flags.length ? `<ul>${UI.scam.flags.map(f => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}</div>${UI.scam.ai ? `<div class="md">${md(UI.scam.ai)}</div>` : UI.scam.loading ? `<p class="muted">Career Mentor is checking…</p>` : ""}` : ""}
  </section>`}`;
};
function scamCheck(t) {
  const low = t.toLowerCase(), flags = [];
  const rules = [
    [/registration fee|training fee|security deposit|refundable|pay (rs|₹|inr)|processing fee|certificate fee|kit fee/, "Asks you to pay money — genuine internships never charge students."],
    [/whatsapp|telegram/, "Recruitment only through WhatsApp/Telegram instead of an official channel."],
    [/@gmail\.com|@yahoo\.|@outlook\.com|@hotmail\./, "Uses a free email address instead of a company domain."],
    [/no interview|without interview|direct selection|selected without/, "Selection without any interview or test."],
    [/urgent|immediately|limited seats|last date today|within 24 hours/, "Pressure tactics — urgent deadlines or 'limited seats'."],
    [/aadhaar|pan card|bank details|otp|upi pin|password/, "Requests sensitive documents, bank details or OTPs early."],
    [/work from home.*(₹|rs\.?|inr)\s?\d{4,}|earn (₹|rs\.?|inr)\s?\d{4,}.*(daily|per day|weekly)/, "Unrealistically high pay for little work."],
    [/like (videos|posts)|rate (hotels|products)|youtube likes|task based/, "'Task' jobs (liking videos, rating products) are a well-known scam pattern."]
  ];
  for (const [re, msg] of rules) if (re.test(low)) flags.push(msg);
  return { flags, level: flags.length >= 2 ? "high" : flags.length === 1 ? "medium" : "low" };
}

const libTabs = () => `<div class="seg">${[["notes", "Notes"], ["syllabus", "Syllabus"], ["papers", "Question papers"]].map(([k, l]) => `<button class="${(UI.libTab || "notes") === k ? "active" : ""}" data-act="libTab" data-tab="${k}">${l}</button>`).join("")}</div>`;
PAGES.notes = () => {
  if (UI.libTab === "syllabus") return syllabusPage();
  if (UI.libTab === "papers") return papersPage();
  const subs = [...new Set(S.notes.map(n => n.subject))].sort();
  return `${head("Notes Hub", "Notes & flashcards", libTabs())}
  <div class="row end"><button class="btn" data-act="toggleAddNote">${UI.addNote ? "Close" : "+ Add note"}</button></div>
  ${UI.addNote ? `<form class="card form" data-submit="addNote">
    <div class="row gap"><label class="field">Title<input name="title" placeholder="e.g. Deadlock basics" required></label><label class="field">Subject<input name="subject" placeholder="e.g. Operating Systems" required list="subjList"></label><label class="field narrow">Semester<select name="semester">${termOptions().map(n => `<option ${String(S.profile.semester) === String(n) ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>
    <label class="field">Notes<textarea name="body" rows="7" required placeholder="Write or paste your notes.\nTip: lines like “Term: meaning” become flashcards automatically."></textarea></label>
    <datalist id="subjList">${[...new Set([...subs, ...S.subjects.map(s => s.name)])].map(s => `<option value="${esc(s)}">`).join("")}</datalist>
    <div class="row gap"><button class="btn">Save note</button></div></form>` : ""}
  <div class="toolbar"><input type="search" placeholder="Search notes…" value="${esc(UI.q || "")}" data-input="noteSearch" aria-label="Search notes">
    <select data-change="noteFilter" aria-label="Filter"><option value="">All subjects</option><option value="__saved" ${UI.filter === "__saved" ? "selected" : ""}>★ Saved</option>${subs.map(s => `<option ${UI.filter === s ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></div>
  <div id="notesList" class="grid g3">${notesList()}</div>`;
};
function notesList() {
  const q = (UI.q || "").trim().toLowerCase();
  let list = S.notes.filter(n => !q || (n.title + " " + n.subject + " " + n.body).toLowerCase().includes(q));
  if (UI.filter === "__saved") list = list.filter(n => n.saved); else if (UI.filter) list = list.filter(n => n.subject === UI.filter);
  if (!list.length) return `<p class="muted">No notes found.</p>`;
  return list.map(n => `<article class="card note">
    <div class="row between"><span class="pill">${esc(n.subject)} · ${termShort()} ${esc(n.semester)}</span><button class="icon-btn sm ${n.saved ? "on" : ""}" data-act="saveNote" data-id="${n.id}" aria-label="Save note">${n.saved ? "★" : "☆"}</button></div>
    <h3>${esc(n.title)}</h3><p class="clamp muted">${esc(n.body.replace(/[#*_`>]+/g, "").replace(/\n{2,}/g, "\n"))}</p>
    <div class="row between"><div class="stars">${[1, 2, 3, 4, 5].map(k => `<button data-act="rate" data-id="${n.id}" data-k="${k}" class="${k <= n.rating ? "on" : ""}" aria-label="Rate ${k}">★</button>`).join("")}</div><small class="muted">${esc(n.author)}</small></div>
    <div class="row gap wrap"><button class="btn sm" data-act="cards" data-id="${n.id}">${S.decks[n.id] ? "Study flashcards" : "Make flashcards"}</button><button class="btn ghost sm" data-act="readNote" data-id="${n.id}">Read</button><button class="btn ghost sm" data-act="summarize" data-id="${n.id}">Summarise</button>${S.decks[n.id] ? `<button class="link small" data-act="remakeCards" data-id="${n.id}">Remake</button>` : ""}${n.own ? `<button class="link small danger" data-act="delNote" data-id="${n.id}">Delete</button>` : ""}</div>
  </article>`).join("");
}

PAGES.ask = () => {
  const prov = connectedProviders();
  return `${head("Doubt Solver", "Ask your doubts", `<div class="row gap wrap"><button class="btn ghost" data-act="voiceMode">${icon("mic")} Voice assistant</button><div class="seg">${[["auto", "One AI · fast"], ["council", "All AIs · best"]].map(([m, l]) => `<button class="${S.settings.mode === m ? "active" : ""}" data-act="mode" data-mode="${m}">${l}</button>`).join("")}</div></div>`)}
  <div class="grid threads-layout ${UI.showThreads ? "show-threads" : ""}">
    <aside class="card threads">
      <button class="btn new-chat" data-act="newThread">＋ New chat</button>
      <input type="search" class="tsearch" placeholder="Search chats…" value="${esc(UI.tq || "")}" data-input="threadSearch" aria-label="Search chats">
      <ul id="threadList" class="tlist">${threadList()}</ul>
      <details class="team"><summary>Agent team & models</summary>
        <ul class="agents">${Object.entries(AGENTS).map(([k, a]) => `<li><span class="av">${a.icon}</span><div><strong>${a.name}</strong><small class="muted">${AGENT_BLURB[k]}</small></div></li>`).join("")}</ul>
        <ul class="list">${Object.entries(PROVIDERS).map(([id, p]) => `<li><span>${p.label} <small class="muted">${p.vendor}</small></span><span class="pill ${prov.includes(id) ? "ok" : ""}">${prov.includes(id) ? "connected" : "off"}</span></li>`).join("")}</ul>
        <p class="small muted">${!prov.length ? `No AI connected — offline mode. <a class="link" href="#/settings">Connect a free AI</a> (2 min).` : S.settings.mode === "council" ? (prov.length > 1 ? "All AIs: every connected AI answers and one combines the best parts." : "“All AIs” needs 2 or more connected AIs — using one for now.") : "One AI: TEXO picks the right helper and asks your main AI; if it fails, the next one answers."}</p>
      </details>
      <p class="tiny muted">🔒 Chats are saved only on this device. Each chat is separate — the AI only remembers the chat you're in.</p>
    </aside>
    <section class="card chat">
      <div class="chat-head"><button class="icon-btn sm thread-toggle" data-act="toggleThreads" aria-label="Show chats">☰</button><strong id="threadTitle" class="grow">${esc(curThread()?.title || "New chat")}</strong>${curThread()?.msgs.length ? `<button class="link small" data-act="renameThread" data-id="${S.activeThread}">Rename</button>` : ""}</div>
      <div id="chatlog" class="chatlog">${chatLog()}</div>
      <form class="composer" data-submit="chat">
        <select id="agentPick" aria-label="Agent"><option value="">Auto (Doubt Solver)</option>${Object.entries(AGENTS).map(([k, a]) => `<option value="${k}">${a.icon} ${a.name}</option>`).join("")}</select>
        <textarea id="chatIn" rows="1" placeholder="Ask any doubt…" aria-label="Your question"></textarea>
        <button type="button" class="icon-btn" data-act="voice" data-target="#chatIn" aria-label="Speak">${icon("mic")}</button><button class="btn">Send</button>
      </form></section>
  </div>`;
};
after.ask = () => {
  if (UI.pending) {
    const p = UI.pending; UI.pending = null;
    if (p.fresh && !UI.thinking) { const cur = curThread(); if (!cur || cur.msgs.length) { const t = newThread(); S.threads.unshift(t); S.activeThread = t.id; } }
    paintChat(); sendChat(p.prompt, p.agent, p.extra);
  } else paintChat();
  $("#chatIn")?.focus();
};

/* ---------- Mock interview: multiple-choice quiz ---------- */
const MCQ_COUNTS = [5, 10, 15];
const OPT_LETTERS = ["A", "B", "C", "D"];
const shuffle = arr => { const x = [...arr]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const fromTuple = t => { const o = shuffle(t.slice(1, 5)); return { q: t[0], o, a: o.indexOf(t[1]), e: t[5], band: t[6] }; };
const fromExtra = x => { const right = x.o[x.a], o = shuffle(x.o); return { q: x.q, o, a: o.indexOf(right), e: x.e }; };
const mcqPool = role => [...(MCQ_BANK[role]?.qs || []).map(fromTuple), ...(S.mcqExtra?.[role] || []).map(fromExtra)];
function startQuiz(role, count) {
  if (!MCQ_BANK[role]) role = defaultQuizRole();
  let pool = shuffle(mcqPool(role));
  if (MCQ_BANK[role].school) { const b = classBand(); pool = [...pool.filter(q => q.band === b), ...pool.filter(q => q.band !== b)]; }   // your class's questions first
  const qs = pool.slice(0, count);
  UI.quiz = { role, qs, i: 0, picked: null, right: 0, wrong: [], done: false };
}
function finishQuiz() {
  const z = UI.quiz; z.done = true;
  const score = Math.round(z.right / z.qs.length * 100);
  if (!z.fromNote) { S.interviews.push({ q: `${MCQ_BANK[z.role].title} quiz · ${z.right}/${z.qs.length}`, score, date: today() }); S.interviews = S.interviews.slice(-200); }
  save();
}
const quizVerdict = pct => pct >= 80 ? "Excellent — you know this topic well! 🎉" : pct >= 60 ? "Good job — revise the questions you missed." : pct >= 40 ? "Getting there — study the explanations below and try again." : "Keep practising — read each explanation, then retake the quiz.";

function quizSetup() {
  const role = validRole(UI.mcqRole), count = UI.mcqCount || 10;
  const extra = (S.mcqExtra?.[role] || []).length, total = (MCQ_BANK[role]?.qs.length || 0) + extra;
  const past = S.interviews.slice(-6).reverse();
  return `<section class="card"><h3>1 · ${isSchool() ? "Choose a subject" : "Choose a job"}</h3>
      <div class="roles" role="radiogroup" aria-label="Job role">${quizRoles().map(k => `<button type="button" role="radio" aria-checked="${k === role}" class="role ${k === role ? "active" : ""}" data-act="pickRole" data-role="${k}"><span aria-hidden="true">${MCQ_BANK[k].emoji}</span>${esc(MCQ_BANK[k].title)}</button>`).join("")}</div>
      <h3>2 · How many questions?</h3>
      <div class="seg" role="radiogroup" aria-label="Number of questions">${MCQ_COUNTS.map(n => `<button type="button" role="radio" aria-checked="${n === count}" class="${n === count ? "active" : ""}" data-act="pickCount" data-n="${n}">${n}</button>`).join("")}</div>
      <div class="row gap wrap start-row"><button class="btn" data-act="startQuiz">Start quiz</button>
        <button class="btn ghost" data-act="genMcq" title="Needs a connected free AI">✨ Make new questions with AI</button></div>
      <small class="muted">${total} questions available for ${esc(MCQ_BANK[role].title)}${extra ? ` (${extra} made by AI)` : ""}. Options are shuffled every time.</small>
    </section>
    <section class="card"><h3>Recent practice</h3>${past.length ? `<ul class="list">${past.map(p => `<li><span class="small">${esc(p.q)}</span><span class="pill ${p.score >= 70 ? "ok" : p.score < 45 ? "warn" : ""}">${p.score}%</span></li>`).join("")}</ul>` : `<p class="muted small">Your quiz scores will show here and count towards your Readiness score.</p>`}</section>`;
}
function quizPlay(z) {
  const q = z.qs[z.i], answered = z.picked !== null, last = z.i === z.qs.length - 1;
  return `<section class="card quiz" aria-label="Question ${z.i + 1} of ${z.qs.length}">
    <div class="row between"><small class="muted">${z.fromNote ? "📝" : MCQ_BANK[z.role].emoji} ${esc(z.fromNote ? z.title : MCQ_BANK[z.role].title)} · Question ${z.i + 1} of ${z.qs.length}</small><button class="link small" data-act="quizQuit">Quit</button></div>
    <div class="progress"><span style="width:${(z.i + (answered ? 1 : 0)) / z.qs.length * 100}%"></span></div>
    <h2 class="qtext">${esc(q.q)}</h2>
    <div class="opts" role="group" aria-label="Choose one answer">${q.o.map((o, k) => `<button type="button" class="opt ${answered ? (k === q.a ? "right" : k === z.picked ? "wrong" : "dim") : ""}" data-act="quizAnswer" data-k="${k}" ${answered ? "disabled" : ""}><b>${OPT_LETTERS[k]}</b><span>${esc(o)}</span>${answered && k === q.a ? `<i class="mark" aria-label="Correct answer">✓</i>` : answered && k === z.picked ? `<i class="mark" aria-label="Your answer, wrong">✕</i>` : ""}</button>`).join("")}</div>
    <div aria-live="polite">${answered ? `<div class="explain ${z.picked === q.a ? "good" : "bad"}"><strong>${z.picked === q.a ? "Correct! ✓" : `Not quite — the answer is ${OPT_LETTERS[q.a]}.`}</strong><p>${esc(q.e)}</p></div>
      <button id="quizNext" class="btn" data-act="quizNext">${last ? "See my score" : "Next question →"}</button>` : `<small class="muted">Tip: press 1–4 on your keyboard to answer.</small>`}</div>
  </section>`;
}
function quizResult(z) {
  const n = z.qs.length, pct = Math.round(z.right / n * 100);
  return `<section class="card"><div class="row gap center wrap">${ring(pct)}<div><h2>${z.right} of ${n} correct</h2><p class="muted">${quizVerdict(pct)}</p></div></div>
    <div class="row gap wrap"><button class="btn" data-act="quizAgain">Try again</button><button class="btn ghost" data-act="quizMenu">${z.fromNote ? "Back to my notes" : isSchool() ? "Choose another subject" : "Choose another job"}</button></div></section>
    ${z.wrong.length ? `<section class="card"><h3>Review what you missed (${z.wrong.length})</h3><ol class="missed">${z.wrong.map(({ q, picked }) => `<li><strong>${esc(q.q)}</strong><div class="ans bad">Your answer: ${esc(q.o[picked])}</div><div class="ans good">Correct: ${esc(q.o[q.a])}</div><p class="muted small">${esc(q.e)}</p></li>`).join("")}</ol></section>` : `<section class="card"><p>🏆 Perfect score — no mistakes to review!</p></section>`}`;
}

PAGES.prep = () => {
  const tab = isSchool() ? "interview" : (UI.prepTab || "interview");
  const tabs = `<div class="seg">${(isSchool() ? [["interview", "Practice quiz"]] : [["interview", "Mock interview"], ["resume", "Resume review"]]).map(([k, l]) => `<button class="${tab === k ? "active" : ""}" data-act="prepTab" data-tab="${k}">${l}</button>`).join("")}</div>`;
  if (tab === "resume") {
    const rv = UI.rv;
    return `${head("Interview Coach", "Resume review", tabs)}
    <div class="grid g2">
      <section class="card"><h3>Upload your resume</h3>
        <label class="file">${icon("upload")}<span>Choose a PDF or a photo of your resume</span><input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" data-change="resumeFile"></label>
        ${UI.resumeStatus ? `<p class="small status" role="status">${esc(UI.resumeStatus)}</p>` : ""}
        <small class="muted">Text PDFs are read on your device. Photos and scanned PDFs are read by <b>Gemini</b> (free key needed) — your photo is shrunk and stripped of location data first.</small>
        <hr><h3>…or paste the text</h3>
        <textarea id="resumeIn" rows="12" aria-label="Resume text" placeholder="Paste the text of your resume here…">${esc(UI.resume || "")}</textarea>
        <div class="row gap"><button class="btn" data-act="reviewResume">Review my resume</button></div></section>
      <section class="card">${rv ? `<div class="row gap center">${ring(rv.score)}<div><h3>ATS checklist</h3><small class="muted">${rv.checks.filter(c => c[1]).length}/${rv.checks.length} checks passed</small></div></div>
        <ul class="checks">${rv.checks.map(([l, ok]) => `<li class="${ok ? "ok" : "bad"}"><span>${ok ? "✓" : "✕"}</span>${esc(l)}</li>`).join("")}</ul>
        ${rv.loading ? `<p class="muted">Resume Reviewer is reading it…</p>` : rv.ai ? `<hr><div class="who">📄 Resume Reviewer <span class="muted">· via ${esc((rv.via || []).join(" + "))}</span></div><div class="md">${md(rv.ai)}</div>` : connectedProviders().length ? "" : `<p class="small muted">Connect a free AI in Settings for rewritten bullet points.</p>`}`
        : empty("Upload or paste your resume to get an ATS checklist and AI suggestions.")}</section>
    </div>`;
  }
  const z = UI.quiz && !UI.quiz.fromNote ? UI.quiz : null;
  return `${head(isSchool() ? "Practice Quiz" : "Interview Coach", isSchool() ? `Class ${esc(S.profile.semester)} subject practice` : "Mock interview", tabs)}
  ${!z ? `<p class="muted intro">${isSchool() ? "Practise with multiple-choice questions for your class — questions for your class come first." : "Practise with multiple-choice questions for your target job."} Pick an answer, see the explanation straight away, and get a score at the end.</p><div class="grid split-quiz">${quizSetup()}</div>` : z.done ? quizResult(z) : quizPlay(z)}`;
};
document.addEventListener("keydown", e => {
  const z = UI.quiz; if (!z || z.done || z.picked !== null || route() !== (z.fromNote ? "notes" : "prep")) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const k = "1234".indexOf(e.key); if (k >= 0 && k < z.qs[z.i].o.length) ACT.quizAnswer({ dataset: { k: String(k) } });
});

/* ---------- Settings: guided free-AI setup ---------- */
const PROV_STEPS = {
  gemini: ["Open Google AI Studio with the button below and sign in with your Google account.", "Click <b>Create API key</b> and accept the terms.", "Copy the key (it starts with <code>AIza</code>), paste it below and press <b>Connect</b>."],
  groq: ["Open the Groq console with the button below and sign up with Google or email.", "Click <b>Create API Key</b> and name it TEXO.", "Copy the key straight away (it starts with <code>gsk_</code> and is shown only once), paste it below and press <b>Connect</b>."],
  openrouter: ["Open OpenRouter with the button below and sign up.", "Click <b>Create Key</b>. Set the credit limit to <b>$1</b> — you won't be charged; TEXO only uses free models.", "Copy the key (it starts with <code>sk-or-</code>), paste it below and press <b>Connect</b>."],
};
const RECOMMENDED = { gemini: "Start here", groq: "Good backup" };
function provCard(id) {
  const pv = PROVIDERS[id], c = S.settings.providers[id] || {}, conn = connectedProviders(), on = conn.includes(id);
  const used = usedToday(id), limit = FREE_LIMITS[id];
  const openSteps = !on && (id === "gemini" || (id === "groq" && conn.includes("gemini")));
  return `<section class="prov-card ${on ? "on" : ""}" aria-label="${pv.label}">
    <div class="row between wrap"><div><strong>${pv.label}</strong> ${RECOMMENDED[id] ? `<span class="pill ok">${RECOMMENDED[id]}</span>` : ""}<small class="muted block">${pv.note}</small></div>
      <span class="pill ${on ? "ok" : ""}">${on ? "✓ Connected" : "Not connected"}</span></div>
    ${on ? `<small class="muted">Used today on this device: <b>${used}</b>${limit ? ` of about ${limit} free` : ""} request${used === 1 ? "" : "s"}${limit && used >= limit ? " — limit reached, TEXO is using your other AIs" : ""}</small>` : ""}
    <details ${openSteps ? "open" : ""}><summary>${on ? "Setup steps" : "How to connect (free, about 2 minutes)"}</summary>
      <ol class="steps-mini">${PROV_STEPS[id].map(x => `<li>${x}</li>`).join("")}</ol>
      <a class="btn ghost sm" href="${pv.signup}" target="_blank" rel="noopener noreferrer">Open ${pv.label} to get a free key ↗</a></details>
    <label class="field">Your ${pv.label} key<input type="password" id="key_${id}" placeholder="${pv.keyHint}" value="${esc(c.key || "")}" autocomplete="off" spellcheck="false"></label>
    <div class="row gap"><button type="button" class="btn sm" data-act="connectProv" data-id="${id}">${on ? "Test again" : "Connect"}</button>${on ? `<button type="button" class="btn ghost sm danger" data-act="disconnectProv" data-id="${id}">Disconnect</button>` : ""}</div>
  </section>`;
}
PAGES.settings = () => {
  const conn = connectedProviders(), theme = S.settings.theme || "auto";
  return `${head("Settings", "Profile, free AI & data")}
  <div class="grid g2">
    <section class="card"><h3>Profile</h3><form class="form" data-submit="profile">${profileFields(S.profile)}<button class="btn">Save profile</button></form>
      <hr><h3>Appearance</h3>
      <div class="seg" role="radiogroup" aria-label="Theme">${[["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]].map(([k, l]) => `<button type="button" role="radio" aria-checked="${theme === k}" class="${theme === k ? "active" : ""}" data-act="setTheme" data-theme="${k}">${l}</button>`).join("")}</div>
    </section>
    <section class="card"><h3>Free AI helpers</h3>
      <p class="small muted">${conn.length ? `Connected: <b>${conn.map(id => PROVIDERS[id].label).join(", ")}</b>. TEXO switches to another one automatically if a free limit runs out.` : "TEXO already works <b>without AI</b>. Connect a free AI to unlock the Doubt Solver, AI notes, flashcards and interview coaching — it's free and takes about 2 minutes. Start with <b>Gemini</b>, then add <b>Groq</b> as a backup."}</p>
      <div class="prov-list">${Object.keys(PROVIDERS).map(provCard).join("")}</div>
      <details class="adv"><summary>Advanced options</summary>
      <form class="form" data-submit="providers">
        <fieldset><legend>How TEXO asks your AIs</legend>
          <label class="check"><input type="radio" name="mode" value="auto" ${S.settings.mode !== "council" ? "checked" : ""}> <span><b>One AI — fast.</b> TEXO picks the right helper and asks your main AI; if it fails, the next one answers.</span></label>
          <label class="check"><input type="radio" name="mode" value="council" ${S.settings.mode === "council" ? "checked" : ""}> <span><b>All AIs — best answer.</b> Every connected AI answers and one combines them. Slower and uses more free requests.</span></label>
          <label class="field">Main AI<select name="preferred">${Object.entries(PROVIDERS).map(([id, pp]) => `<option value="${id}" ${S.settings.preferred === id ? "selected" : ""}>${pp.label}</option>`).join("")}</select></label>
        </fieldset>
        <fieldset><legend>Privacy</legend>
          <label class="check"><input type="checkbox" name="privateMode" ${S.settings.privateMode ? "checked" : ""}> <span><b>Private mode</b> — never send my exams, plan or scores to AI (answers become more general).</span></label>
          <label class="check"><input type="checkbox" name="shareCollege" ${S.settings.shareCollege ? "checked" : ""}> <span>Share my ${isSchool() ? "school" : "college"} name (for syllabus-specific answers). Your name is never sent.</span></label>
          <small class="muted">With “All AIs”, your question goes to every connected AI. Free AI services may keep what you type — never paste passwords, phone numbers, Aadhaar/ID or bank details.</small>
        </fieldset>
        <label class="check"><input type="checkbox" name="web" ${S.settings.web ? "checked" : ""}> <span>${icon("globe")} Live web search — Gemini answers with Google Search and cites sources</span></label>
        <fieldset><legend>Models</legend>
          <small class="muted">Leave on <b>auto</b>: TEXO picks a free model and replaces retired ones by itself.</small>
          ${Object.entries(PROVIDERS).map(([id, pv]) => `<label class="field">${pv.label} model<input name="model_${id}" value="${esc((S.settings.providers[id] || {}).model || pv.model)}" list="models_${id}" spellcheck="false"></label><datalist id="models_${id}">${(UI.modelLists?.[id] || []).map(m => `<option value="${esc(m)}">`).join("")}</datalist>`).join("")}
        </fieldset>
        <button class="btn">Save advanced options</button></form></details>
      <p class="small muted">🔒 Keys stay in this browser and go only to the AI you choose, through TEXO's own server on this PC. TEXO never asks for passwords, OTPs or bank details — treat any AI answer that does as a scam.</p>
    </section>
    <section class="card"><h3>Backup & restore</h3>
      <div id="autoBackups" class="small muted">Checking automatic backups…</div>
      <hr><p class="small muted">Download a backup file to move your data to another device.</p>
      <label class="check"><input type="checkbox" id="incKeys"> Include API keys in the downloaded file</label>
      <div class="row gap wrap"><button class="btn" data-act="export">Download backup</button><label class="btn ghost">Restore from file<input type="file" accept=".json,application/json" data-change="import" hidden></label><button class="btn ghost danger" data-act="reset">Reset everything</button></div>
      <hr><h3>Chat privacy</h3>
      <p class="small muted">You have <b>${S.threads.length}</b> saved chat${S.threads.length === 1 ? "" : "s"}, stored only on this device. Each chat is separate: the AI only sees the chat you're in.</p>
      <button class="btn ghost danger sm" data-act="deleteAllThreads">Delete all chats</button>
    </section>
  </div>`;
};

/* ---------- actions ---------- */
const ACT = {
  timer: toggleTimer, timerReset: resetTimer,
  voice: el => voice(el.dataset.target, el),
  genPlan: () => { if (!S.subjects.length) toast("Tip: add subjects in the Planner to get study blocks."); generatePlan(); render(); toast("Your week is planned ✓"); },
  toggleTask: el => { toggleTask(el.dataset.id); render(); },
  delTask: el => { const x = S.tasks.find(t => t.id === el.dataset.id); if (x?.done) logActivity(-x.minutes, x.date); S.tasks = S.tasks.filter(t => t.id !== el.dataset.id); save(); render(); },
  delSubject: el => { const id = el.dataset.id, s = S.subjects.find(x => x.id === id); if (!confirm(`Remove ${s?.name || "this subject"} and its planned tasks?`)) return; S.subjects = S.subjects.filter(s => s.id !== id); S.tasks = S.tasks.filter(t => !(t.subjectId === id && !t.done)); if (UI.editExam === id) UI.editExam = null; save(); render(); },
  planTab: el => { UI.planTab = el.dataset.tab; render(); },
  setHours: el => { S.profile.hours = +el.dataset.h; generatePlan(); render(); toast(`Daily study time set to ${el.dataset.h} h — weekly plan updated ✓`); },
  editExam: el => { UI.planTab = "exams"; UI.editExam = el.dataset.id; render(); window.scrollTo(0, 0); },
  cancelEdit: () => { UI.editExam = null; render(); },
  clearStrategy: () => { UI.strategy = null; render(); },
  printPlan: () => { document.querySelectorAll(".exam details").forEach(d => d.open = true); window.print(); },
  topicsFromSyllabus: () => {
    const name = ($("[name=name]").value || "").toLowerCase().trim();
    const s = S.syllabi.find(x => x.subject.toLowerCase() === name) || S.syllabi.find(x => name && x.subject.toLowerCase().includes(name)) || S.syllabi[0];
    const topics = s.units.flatMap(u => u.title ? [`${u.name}: ${u.title}`] : u.topics.slice(0, 4));
    if (!topics.length) return toast("No units detected in that syllabus.");
    $("[name=topics]").value = topics.join("\n"); if (!$("[name=name]").value) $("[name=name]").value = s.subject;
    toast(`Filled ${topics.length} topics from ${s.subject} syllabus`);
  },
  examAsk: el => { const s = S.subjects.find(x => x.id === el.dataset.id); goAsk(`My ${s.type || "exam"} for ${s.name} is on ${s.exam}. Portions: ${(s.topics || []).join(", ") || "not listed"}. Explain the most important topic first, simply, with an example and a likely exam question.`, "tutor"); },
  aiStrategy: async () => {
    if (!connectedProviders().length) return toast("Connect an AI model in Settings for an AI strategy — your plan above already works offline.");
    const st = UI.strategy = { loading: true }; render();
    const have = hoursAvailable();
    const list = upcomingExams().map(s => `- ${s.name} (${s.type || "exam"}) on ${s.exam}, ${daysBetween(today(), s.exam)} days left, ${DIFF[s.difficulty]}, ${s.progress}% prepared, needs ~${hoursNeeded(s)} h, has ~${have[s.id]} h. Topics: ${(s.topics || []).join(", ") || "not listed"}`).join("\n");
    try { const r = await orchestrate(`Build my exam strategy for these upcoming exams/tests. I can study ${S.profile.hours} h per day.\n${list}\n\nGive: 1) priority order with reasons, 2) which topics to study first in each subject (most marks for least effort), 3) a day-by-day plan for the next 7 days with time blocks, 4) how to revise in the last 2 days, 5) one warning if anything is unrealistic.`, { forceAgent: "planner", mode: S.settings.mode }); st.text = r.text + `\n\n_via ${r.via.join(" + ")}_`; }
    catch (e) { st.text = `AI strategy failed: ${e.message}`; }
    st.loading = false; if (route() === "planner" && UI.strategy === st) render();
  },
  viewGoal: el => { UI.goal = el.dataset.goal; render(); },
  setGoal: el => { S.profile.goal = el.dataset.goal; UI.goal = null; save(); render(); toast("Goal updated — regenerate your plan to include it."); },
  toggleStep: el => { const g = el.dataset.goal, i = el.dataset.i; S.road[g] = S.road[g] || {}; S.road[g][i] = !S.road[g][i]; if (S.road[g][i]) logActivity(1); save(); render(); },
  askStep: el => { const g = ROADMAPS[el.dataset.goal], s = g.steps[+el.dataset.i]; goAsk(`I'm working towards becoming a ${g.title}. Explain the step "${s.t}" (${s.d}): what exactly to learn, a 2-week mini plan using free resources, and one small project to prove the skill.`, "mentor"); },
  toggleAddNote: () => { UI.addNote = !UI.addNote; render(); },
  saveNote: el => { const n = S.notes.find(x => x.id === el.dataset.id); n.saved = !n.saved; save(); $("#notesList").innerHTML = notesList(); },
  rate: el => { const n = S.notes.find(x => x.id === el.dataset.id); n.rating = +el.dataset.k; save(); $("#notesList").innerHTML = notesList(); },
  delNote: el => { if (!confirm("Delete this note?")) return; S.notes = S.notes.filter(x => x.id !== el.dataset.id); delete S.decks[el.dataset.id]; save(); render(); },
  readNote: el => { const n = S.notes.find(x => x.id === el.dataset.id); showModal(`<div class="row between"><div><div class="eyebrow">${esc(n.subject)} · ${termShort()} ${esc(n.semester)}</div><h2>${esc(n.title)}</h2></div><button class="icon-btn" data-act="closeModal" aria-label="Close">✕</button></div><div class="note-body md">${md(n.body)}</div><div class="row gap end"><button class="btn ghost" data-act="summarize" data-id="${n.id}">Summarise with AI</button><button class="btn" data-act="cards" data-id="${n.id}">Flashcards</button></div>`); },
  summarize: el => { const n = S.notes.find(x => x.id === el.dataset.id); closeModal(); goAsk(`Summarise this note into crisp exam revision points, then give 3 likely exam questions.\n\n${untrusted("note", `Title: ${n.title} (${n.subject})\n${n.body}`)}`, "librarian"); },
  cards: el => { const id = el.dataset.id; if (S.decks[id]) openDeck(id); else makeCards(id, el); },
  remakeCards: el => { delete S.decks[el.dataset.id]; makeCards(el.dataset.id, el); },
  closeModal, deckFlip: () => { D.flip = !D.flip; paintDeck(); },
  deckNext: el => { D.known += +el.dataset.k; D.i++; D.flip = false; paintDeck(); },
  deckRestart: () => { D.i = 0; D.known = 0; D.flip = false; paintDeck(); },
  suggest: el => sendChat(el.dataset.q),
  mode: el => { S.settings.mode = el.dataset.mode; save(); render(); },
  moreMenu: () => showModal(`<div class="row between"><h2>More</h2><button class="icon-btn" data-act="closeModal" aria-label="Close">✕</button></div>
    <nav class="more-list" aria-label="More pages">${NAV.filter(([id]) => !NAV_MAIN.has(id)).map(([id, label, ic]) => `<a href="#/${id}" data-act="closeModal">${icon(ic)}<span>${navLabel(id, label)}</span></a>`).join("")}</nav>`, "More pages"),
  pickLevel: el => {
    const level = el.dataset.level, f = el.closest("form"); if (level === (S.profile.level || "college")) return;
    const cur = f ? readProfile(f) : {};
    S.profile = { ...S.profile, ...cur, level, college: "", semester: level === "school" ? "10" : "3", goal: defaultGoal(level), board: level === "school" ? (S.profile.board || "CBSE") : "", stream: level === "school" ? (S.profile.stream || STREAMS[0]) : "" };
    if (S.profile.name) { applyLevelDefaults(); save(); toast(level === "school" ? "Switched to School mode 🏫" : "Switched to College mode 🎓"); }
    render();
  },
  toggleAllCareers: () => { UI.allCareers = !UI.allCareers; render(); },
  hideChecklist: () => { S.settings.hideChecklist = true; save(); render(); },
  goExams: (el, e) => { e.preventDefault(); UI.planTab = "exams"; location.hash = "#/planner"; },
  newThread: () => {
    const cur = curThread();
    if (cur && !cur.msgs.length) { UI.showThreads = false; render(); return $("#chatIn")?.focus(); }   // reuse an empty chat
    const t = newThread(); S.threads.unshift(t); S.activeThread = t.id; UI.showThreads = false; save(); render();
  },
  openThread: el => { S.activeThread = el.dataset.id; UI.showThreads = false; save(); render(); },
  renameThread: el => {
    const t = S.threads.find(x => x.id === el.dataset.id); if (!t) return;
    const name = prompt("Rename this chat:", t.title);
    if (name && name.trim()) { t.title = name.trim().slice(0, 60); save(); paintChat(); }
  },
  deleteThread: el => {
    const t = S.threads.find(x => x.id === el.dataset.id); if (!t) return;
    if (UI.thinking === t.id) return toast("Wait for TEXO to finish answering first.");
    if (t.msgs.length && !confirm(`Delete “${t.title}”? This can't be undone.`)) return;
    S.threads = S.threads.filter(x => x.id !== t.id);
    if (S.activeThread === t.id) S.activeThread = sortedThreads()[0]?.id || null;
    save(); render(); toast("Chat deleted");
  },
  deleteAllThreads: () => {
    if (!S.threads.length) return toast("No chats to delete.");
    if (!confirm(`Delete all ${S.threads.length} chats? This can't be undone.`)) return;
    S.threads = []; S.activeThread = null; save(); render(); toast("All chats deleted");
  },
  toggleThreads: () => { UI.showThreads = !UI.showThreads; $(".threads-layout")?.classList.toggle("show-threads", UI.showThreads); },
  prepTab: el => { UI.prepTab = el.dataset.tab; render(); },
  pickRole: el => { UI.mcqRole = el.dataset.role; render(); },
  pickCount: el => { UI.mcqCount = +el.dataset.n; render(); },
  startQuiz: () => { startQuiz(validRole(UI.mcqRole), UI.mcqCount || 10); render(); },
  quizAnswer: el => {
    const z = UI.quiz; if (!z || z.done || z.picked !== null) return;
    z.picked = +el.dataset.k; const q = z.qs[z.i];
    if (z.picked === q.a) z.right++; else z.wrong.push({ q, picked: z.picked });
    render(); $("#quizNext")?.focus();
  },
  quizNext: () => { const z = UI.quiz; if (!z) return; z.i++; z.picked = null; if (z.i >= z.qs.length) finishQuiz(); render(); },
  quizQuit: () => { if (UI.quiz && !confirm("Quit this quiz? Your answers so far won't be saved.")) return; UI.quiz = null; render(); },
  quizAgain: () => { const z = UI.quiz; if (z.fromNote) UI.quiz = { ...z, qs: shuffle(z.qs).map(q => fromExtra({ q: q.q, o: q.o, a: q.a, e: q.e })), i: 0, picked: null, right: 0, wrong: [], done: false }; else startQuiz(z.role, z.qs.length); render(); },
  quizMenu: () => { if (MCQ_BANK[UI.quiz?.role]) UI.mcqRole = UI.quiz.role; UI.quiz = null; render(); },
  genMcq: async el => {
    const role = validRole(UI.mcqRole);
    if (!connectedProviders().length) return toast("Connect a free AI in Settings → Free AI helpers to make new questions.");
    el.disabled = true; el.textContent = "Writing questions…";
    try {
      const r = await orchestrate(`${MCQ_BANK[role].school ? `Write 8 NEW multiple-choice practice questions on ${MCQ_BANK[role].title} for a ${studentDesc()}, matching the school syllabus.` : `Write 8 NEW multiple-choice interview questions for a "${MCQ_BANK[role].title}" job, for a ${studentDesc()}.`} Each must have exactly 4 different options and exactly one correct answer, and test understanding rather than memorised definitions. Reply ONLY with a JSON array like [{"q":"question","o":["option 1","option 2","option 3","option 4"],"a":0,"e":"one-line explanation"}] where "a" is the index (0 to 3) of the correct option.`, { forceAgent: "coach", mode: "auto", web: false, history: [] });
      const m = r.text.match(/\[[\s\S]*\]/); const arr = m ? JSON.parse(m[0]) : [];
      const good = (Array.isArray(arr) ? arr : []).filter(validMcq).map(cleanMcq);
      if (!good.length) throw new Error("The AI didn't return usable questions — please try again.");
      S.mcqExtra = S.mcqExtra || {}; S.mcqExtra[role] = [...(S.mcqExtra[role] || []), ...good].slice(-40); save();
      toast(`${good.length} new questions added for ${MCQ_BANK[role].title} ✓`);
    } catch (e) { toast(e.message.startsWith("Unexpected") ? "The AI's answer couldn't be read — please try again." : e.message); }
    render();
  },
  reviewResume: async () => {
    const txt = $("#resumeIn").value; if (txt.trim().length < 40) return toast("Paste your full resume text first.");
    UI.resume = txt; const rv = UI.rv = { ...reviewResume(txt), loading: connectedProviders().length > 0 }; render();
    if (rv.loading) {
      try { const r = await orchestrate(`Review my resume. My goal is ${ROADMAPS[S.profile.goal].title}.\n\n${untrusted("resume", txt)}`, { forceAgent: "reviewer", mode: "auto" }); rv.ai = r.text; rv.via = r.via; }
      catch (e) { rv.ai = `AI review failed: ${e.message}`; }
      rv.loading = false; if (route() === "prep" && UI.rv === rv) render();
    }
  },
  checkOffer: async () => {
    const txt = $("#offerIn").value.trim(); if (txt.length < 20) return toast("Paste the full offer text first.");
    UI.offer = txt; const sc = UI.scam = { ...scamCheck(txt), loading: connectedProviders().length > 0 }; render();
    if (sc.loading) {
      try { const r = await orchestrate(`Is this internship/job offer genuine or a scam? Give a verdict (Likely genuine / Suspicious / Likely scam), the red or green flags, and exactly how I can verify it.\n\n${untrusted("job-offer", txt)}`, { forceAgent: "mentor", mode: "auto" }); sc.ai = r.text; }
      catch (e) { sc.ai = `AI check failed: ${e.message}`; }
      sc.loading = false; if (route() === "roadmap" && UI.scam === sc) render();
    }
  },
  connectProv: async el => {
    const id = el.dataset.id, pv = PROVIDERS[id];
    const key = ($("#key_" + id)?.value || "").trim();
    if (!key) return toast("Paste your " + pv.label + " key first.");
    const prev = S.settings.providers[id] || {};
    const model = ($("[name=model_" + id + "]")?.value || prev.model || pv.model).trim() || "auto";
    S.settings.providers[id] = { key, model, enabled: true };
    el.disabled = true; el.textContent = "Connecting…";
    try {
      await callProvider(id, "Reply with the single word OK.", [{ role: "user", content: "Test" }]);
      save(); toast(pv.label + " connected ✓ — TEXO's AI is ready");
      if (pv.compat) listCompatModels(id, key).then(list => { UI.modelLists = { ...(UI.modelLists || {}), [id]: list.filter(m => id !== "openrouter" || m.endsWith(":free")) }; }).catch(() => {});
      render();
    } catch (e) { S.settings.providers[id] = prev; save(); toast(e.message); el.disabled = false; el.textContent = "Connect"; }
  },
  disconnectProv: el => { const id = el.dataset.id; S.settings.providers[id] = { key: "", model: PROVIDERS[id].model, enabled: false }; save(); render(); toast(PROVIDERS[id].label + " disconnected"); },
  setTheme: el => { S.settings.theme = el.dataset.theme; save(); applyTheme(); render(); },
  testProv: async el => {
    const id = el.dataset.id, pv = PROVIDERS[id];
    const key = ($(`[name=key_${id}]`)?.value || "").trim(), model = $(`[name=model_${id}]`).value.trim() || "auto";
    if (!key) return toast("Paste your free API key first.");
    const saved = S.settings.providers[id]; S.settings.providers[id] = { key, model, enabled: true };
    if (pv.compat) listCompatModels(id, key).then(list => { UI.modelLists = { ...(UI.modelLists || {}), [id]: list.filter(m => id !== "openrouter" || m.endsWith(":free")) };
      const dl = $(`#models_${id}`); if (dl) dl.innerHTML = UI.modelLists[id].map(m => `<option value="${esc(m)}">`).join(""); }).catch(() => {});
    el.disabled = true; el.textContent = "Testing…";
    try {
      await callProvider(id, "Reply with the single word OK.", [{ role: "user", content: "Test" }]);
      const used = S.settings.providers[id].model;          // may have been auto-updated (e.g. retired Gemini model)
      $(`[name=model_${id}]`).value = used;
      toast(`${PROVIDERS[id].label} works ✓ (${used}) — now click “Save AI settings”.`);
    } catch (e) { toast(e.message); }
    S.settings.providers[id] = saved; save(); el.disabled = false; el.textContent = "Test";
  },
  export: () => {
    const data = JSON.parse(JSON.stringify(S));
    if (!$("#incKeys").checked) for (const id in data.settings.providers) data.settings.providers[id].key = "";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = `texo-backup-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("Backup downloaded ✓");
  },
  reset: () => { if (!confirm("Delete ALL TEXO data on this device? This cannot be undone — download a backup first if unsure.")) return; localStorage.removeItem(STORE); S = defaults(); resetTimer(); location.hash = "#/dashboard"; render(); }
};

const SUBMIT = {
  setup: (f, e) => {
    S.profile = readProfile(f); applyLevelDefaults();
    if (e.submitter?.value === "demo") {
      S.subjects = (isSchool() ? DEMO_SCHOOL_SUBJECTS : DEMO_SUBJECTS).map(d => ({ id: uid(), name: d.name, type: d.type, topics: d.topics, exam: addDays(today(), d.examOffset), difficulty: d.difficulty, progress: 10 }));
      generatePlan();
    }
    save(); render(); toast(`Welcome, ${S.profile.name.split(" ")[0]}!`);
  },
  profile: f => { const was = S.profile.level; S.profile = readProfile(f); if (was !== S.profile.level) applyLevelDefaults(); save(); render(); toast("Profile saved ✓"); },
  quickAsk: () => { const q = $("#qa").value.trim(); if (q) goAsk(q); },
  chat: () => { const el = $("#chatIn"), v = el.value; el.value = ""; sendChat(v, $("#agentPick").value); },
  saveExam: f => {
    const d = new FormData(f), id = d.get("id");
    const data = { name: d.get("name").trim(), type: d.get("type"), exam: d.get("exam"), difficulty: +d.get("difficulty"), topics: parseTopics(d.get("topics")), progress: +d.get("progress") };
    if (id) Object.assign(S.subjects.find(s => s.id === id), data);
    else S.subjects.push({ id: uid(), ...data });
    UI.editExam = null; UI.strategy = null;
    generatePlan(); render(); window.scrollTo(0, 0);
    toast(`${id ? "Updated" : "Added"} ${data.name} — prep plan and weekly plan updated ✓`);
  },
  addTask: f => { const d = new FormData(f); S.tasks.push({ id: uid(), title: d.get("title").trim(), date: d.get("date") || today(), minutes: Math.max(5, +d.get("minutes") || 30), done: false, auto: false }); save(); render(); },
  addNote: f => { const d = new FormData(f); S.notes.unshift({ id: uid(), title: d.get("title").trim(), subject: d.get("subject").trim(), semester: d.get("semester"), body: d.get("body").trim(), author: "You", rating: 0, saved: true, own: true }); UI.addNote = false; save(); render(); toast("Note saved ✓"); },
  providers: f => {
    const d = new FormData(f);
    for (const id in PROVIDERS) { const c = S.settings.providers[id] || {}; S.settings.providers[id] = { ...c, model: (d.get("model_" + id) || PROVIDERS[id].model).trim() || "auto" }; }
    S.settings.mode = d.get("mode") === "council" ? "council" : "auto";
    S.settings.preferred = PROVIDERS[d.get("preferred")] ? d.get("preferred") : "gemini";
    S.settings.web = d.get("web") === "on"; S.settings.shareCollege = d.get("shareCollege") === "on"; S.settings.privateMode = d.get("privateMode") === "on";
    save(); render(); toast("Saved ✓");
  }
};

function importData(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(r.result);
      if (!data.profile || !Array.isArray(data.tasks)) throw new Error("not a TEXO backup");
      const keys = S.settings.providers;
      sanitizeState(JSON.parse(JSON.stringify({ ...defaults(), ...data, profile: { ...defaults().profile, ...data.profile } })));      // throws before anything is overwritten if the file is unusable
      localStorage.setItem(STORE, JSON.stringify(data)); S = load();
      for (const id in keys) if (!S.settings.providers[id].key) S.settings.providers[id].key = keys[id].key;
      save(); render(); toast("Backup restored ✓");
    } catch (e) { toast("Couldn't restore: " + e.message); }
  };
  r.readAsText(file);
}

/* ---------- router & events ---------- */
const route = () => location.hash.replace(/^#\/?/, "") || "dashboard";
function render() {
  let r = route(); if (!PAGES[r]) r = "dashboard";
  if (!S.profile.name) r = "dashboard";
  const inMore = !NAV_MAIN.has(r);
  $("#nav").innerHTML = NAV.map(([id, label, ic]) => `<a href="#/${id}" class="${id === r ? "active" : ""} ${NAV_MAIN.has(id) ? "" : "secondary"}" ${id === r ? 'aria-current="page"' : ""}>${icon(ic)}<span class="long">${navLabel(id, label)}</span><span class="short">${navShort(id, label)}</span></a>`).join("")
    + `<button type="button" class="more ${inMore ? "active" : ""}" data-act="moreMenu" aria-haspopup="dialog">${icon("settings")}<span class="short">More</span></button>`;
  document.body.classList.toggle("onboarding", !S.profile.name);
  $("#main").innerHTML = PAGES[r]();
  refreshLists();
  after[r]?.();
  paintTimer();
}
window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });
document.addEventListener("click", e => {
  if (e.target.id === "modal") return closeModal();
  const el = e.target.closest("[data-act]"); if (!el || !ACT[el.dataset.act]) return;
  if (el.tagName === "A") e.preventDefault();
  ACT[el.dataset.act](el, e);
});
document.addEventListener("submit", e => { const f = e.target.closest("[data-submit]"); if (!f) return; e.preventDefault(); SUBMIT[f.dataset.submit]?.(f, e); });
document.addEventListener("input", e => {
  if (e.target.dataset.input === "noteSearch") { UI.q = e.target.value; $("#notesList").innerHTML = notesList(); }
  if (e.target.dataset.input === "confRange") $("#confVal").textContent = e.target.value + "%";
  if (e.target.dataset.input === "threadSearch") { UI.tq = e.target.value; paintThreads(); }
  if (e.target.id === "chatIn") { e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px"; }
});
document.addEventListener("change", e => {
  const c = e.target.dataset.change;
  if (c === "noteFilter") { UI.filter = e.target.value; $("#notesList").innerHTML = notesList(); }
  if (c === "import") importData(e.target.files[0]);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && $("#modal").classList.contains("open")) closeModal();
  if (e.key === "Tab" && $("#modal").classList.contains("open")) trapFocus(e, $("#modal"));
  if (e.key === "Tab" && $("#drawer")?.classList.contains("open")) trapFocus(e, $("#drawer"));
  if (e.key === "Enter" && !e.shiftKey && e.target.id === "chatIn") { e.preventDefault(); e.target.form.requestSubmit(); }
});
/* render() is called from features.js once every page is registered */
