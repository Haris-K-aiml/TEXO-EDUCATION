/* TEXO – Scholarship tracker. TEXO holds NO scholarship listings of its own (they change and must come from the official source):
 * students add scholarships they found on official portals, then track deadlines, documents and status, and check eligibility
 * against the criteria printed in the official notification. */

ICONS.scholar = '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/>';
NAV.splice(NAV.findIndex(n => n[0] === "community"), 0, ["scholar", "Scholarships", "scholar"]);
NAV_SHORT.scholar = "Scholarships";

const SCH_STATUS = ["Planning", "Preparing documents", "Applied", "Awarded", "Not selected"];
const SCH_DOCS = ["Aadhaar card", "Latest mark sheet", "Income certificate", "Caste / category certificate (if applicable)", "Bank passbook (account in your name)", "Bonafide / admission proof from school or college", "Passport-size photo", "Fee receipt"];
const SCH_PORTALS = [
  ["National Scholarship Portal (Govt. of India)", "https://scholarships.gov.in", "Central and many state schemes — apply and track here"],
  ["AICTE student schemes", "https://www.aicte-india.org/schemes/students-development-schemes", "For technical / engineering students"],
  ["UGC scholarships and fellowships", "https://www.ugc.gov.in", "Higher education schemes and notices"],
  ["INSPIRE (Dept. of Science & Technology)", "https://online-inspire.gov.in", "Science scholarships and fellowships"],
  ["Ministry of Education", "https://www.education.gov.in", "Announcements for national schemes"],
  ["Buddy4Study (private listing site)", "https://www.buddy4study.com", "Aggregator, not official — always confirm on the provider's own page"]];

function SCH() {
  const a = v => Array.isArray(v) ? v : [];
  const l = S.sch && typeof S.sch === "object" ? S.sch : (S.sch = {});
  l.items = a(l.items).slice(0, 200).map(x => ({
    id: safeId(x.id), name: str(x.name, 120), link: /^https?:\/\//i.test(String(x.link)) ? str(x.link, 300) : "", deadline: ISO_DAY.test(String(x.deadline)) ? x.deadline : "",
    status: SCH_STATUS.includes(x.status) ? x.status : "Planning", note: str(x.note, 400), amount: str(x.amount, 40), remind: !!x.remind,
    rules: { minMarks: num(x.rules?.minMarks, 0, 100, 0), maxIncome: num(x.rules?.maxIncome, 0, 1e9, 0), cats: str(x.rules?.cats, 80), level: str(x.rules?.level, 30), course: str(x.rules?.course, 60), state: str(x.rules?.state, 40) },
    docs: a(x.docs).slice(0, 30).map(d => ({ t: str(d.t, 100), done: !!d.done })) }));
  l.me = { marks: num(l.me?.marks, 0, 100, 0), income: num(l.me?.income, 0, 1e9, 0), cat: str(l.me?.cat, 30), state: str(l.me?.state, 40), course: str(l.me?.course, 60) };
  return l;
}
UI.schView = null;
const daysTo = d => d ? Math.round((new Date(d + "T00:00:00") - new Date(today() + "T00:00:00")) / 864e5) : null;
function schCheck(x) {            // compares YOUR details with the criteria YOU copied from the official notice
  const me = SCH().me, r = x.rules, why = [], unknown = [];
  if (r.minMarks) { if (!me.marks) unknown.push("your marks %"); else if (me.marks < r.minMarks) why.push(`needs ${r.minMarks}% marks (you entered ${me.marks}%)`); }
  if (r.maxIncome) { if (!me.income) unknown.push("family income"); else if (me.income > r.maxIncome) why.push(`family income limit ₹${r.maxIncome} (you entered ₹${me.income})`); }
  if (r.cats) { if (!me.cat) unknown.push("your category"); else if (!r.cats.toLowerCase().split(/[,/]/).map(s => s.trim()).filter(Boolean).some(c => c === "all" || me.cat.toLowerCase().includes(c) || c.includes(me.cat.toLowerCase()))) why.push(`open to: ${r.cats}`); }
  if (r.state && me.state && !/all|any/i.test(r.state) && r.state.toLowerCase() !== me.state.toLowerCase()) why.push(`only for ${r.state} residents`);
  if (r.course && me.course && !me.course.toLowerCase().includes(r.course.toLowerCase()) && !r.course.toLowerCase().includes(me.course.toLowerCase())) why.push(`for course: ${r.course}`);
  const none = !r.minMarks && !r.maxIncome && !r.cats && !r.state && !r.course;
  if (none) return { cls: "", t: "Add the eligibility rules from the official notice to check." };
  if (why.length) return { cls: "warn", t: "Looks NOT eligible: " + why.join("; ") + "." };
  if (unknown.length) return { cls: "", t: `Fill in ${unknown.join(", ")} (top of page) to finish the check.` };
  return { cls: "ok", t: "Matches the rules you entered. Final eligibility is decided by the provider — read the official notice." };
}
function schUpcoming() { return SCH().items.filter(x => x.deadline && !["Applied", "Awarded", "Not selected"].includes(x.status) && daysTo(x.deadline) >= 0 && daysTo(x.deadline) <= 14).sort((a, b) => a.deadline.localeCompare(b.deadline)); }

PAGES.scholar = () => {
  const s = SCH(), open = UI.schView && s.items.find(x => x.id === UI.schView);
  if (open) return schDetail(open);
  const up = schUpcoming(), q = (UI.schQ || "").toLowerCase(), list = s.items.filter(x => (!UI.schStatus || x.status === UI.schStatus) && (!q || x.name.toLowerCase().includes(q))).sort((a, b) => (a.deadline || "9").localeCompare(b.deadline || "9"));
  return head("Scholarships", "Never miss a deadline", "")
  + `<div class="callout">TEXO does <b>not</b> list scholarships itself — they change often and must come from the official source. Find them on the portals below, then add them here to track the deadline, documents and status. <b>Genuine scholarships never ask you to pay a fee to apply or to receive the money.</b></div>
  ${up.length ? `<div class="card"><h3>⏰ Deadlines in the next 14 days</h3><ul class="list">${up.map(x => `<li><span class="small"><b>${esc(x.name)}</b> — ${esc(x.deadline)}</span><span class="pill ${daysTo(x.deadline) <= 3 ? "warn" : ""}">${daysTo(x.deadline) === 0 ? "today" : daysTo(x.deadline) + " d"}</span></li>`).join("")}</ul></div>` : ""}
  <div class="grid g2"><section class="card"><h3>Official places to search</h3><ul class="list">${SCH_PORTALS.map(p => `<li><span class="small"><a href="${p[1]}" target="_blank" rel="noopener noreferrer">${esc(p[0])}</a><br><span class="muted">${esc(p[2])}</span></span></li>`).join("")}</ul>
      <p class="small muted">State scholarships: search "&lt;your state&gt; scholarship portal" and open the <b>.gov.in</b> result.</p>
      <button class="btn ghost sm" data-act="schAsk">✨ Ask TEXO which kinds of scholarships to look for</button></section>
    <section class="card"><h3>My details (for the eligibility check)</h3><form data-submit="schMe" class="stack"><div class="row gap wrap"><label class="field narrow">Last marks %<input type="number" name="marks" min="0" max="100" value="${s.me.marks || ""}"></label><label class="field narrow">Family income / year (₹)<input type="number" name="income" min="0" value="${s.me.income || ""}"></label></div>
      <div class="row gap wrap"><label class="field narrow">Category<input name="cat" maxlength="30" placeholder="General / OBC / SC / ST / EWS…" value="${esc(s.me.cat)}"></label><label class="field narrow">State<input name="state" maxlength="40" value="${esc(s.me.state)}"></label></div>
      <label class="field">Course / class<input name="course" maxlength="60" value="${esc(s.me.course || (S.profile.level === "school" ? "Class " + S.profile.semester : ""))}"></label><button class="btn sm">Save</button></form><small class="muted">Stays on this device.</small></section></div>
  <section class="card"><h3>Add a scholarship</h3><form data-submit="schAdd" class="stack"><div class="row gap wrap"><label class="field">Name<input name="name" required maxlength="120" placeholder="Exactly as on the official page"></label><label class="field narrow">Deadline<input type="date" name="deadline"></label></div>
    <label class="field">Official link<input type="url" name="link" placeholder="https://…"></label><div class="row gap wrap"><label class="field narrow">Amount (optional)<input name="amount" maxlength="40" placeholder="₹10,000 / year"></label>
    <label class="chk"><input type="checkbox" name="remind" checked> Remind me 3 days and 1 day before</label></div>
    <details><summary>Eligibility rules from the notice (optional)</summary><div class="row gap wrap"><label class="field narrow">Min marks %<input type="number" name="minMarks" min="0" max="100"></label><label class="field narrow">Max family income (₹)<input type="number" name="maxIncome" min="0"></label>
      <label class="field narrow">Categories<input name="cats" placeholder="e.g. SC, ST, OBC or All"></label><label class="field narrow">State<input name="state" placeholder="or All"></label><label class="field narrow">Course<input name="course"></label></div></details>
    <button class="btn sm">Add to my tracker</button></form></section>
  <div class="row gap wrap"><input type="search" class="tsearch" placeholder="Search my scholarships…" value="${esc(UI.schQ || "")}" data-input="schSearch" aria-label="Search scholarships">
    <select data-change="schStatus" aria-label="Filter by status"><option value="">All statuses</option>${SCH_STATUS.map(t => `<option ${UI.schStatus === t ? "selected" : ""}>${t}</option>`).join("")}</select></div>
  ${list.map(x => { const dl = daysTo(x.deadline), dn = x.docs.filter(d => d.done).length; return `<article class="card"><div class="row gap wrap between"><h3><a href="#/scholar" data-act="schOpen" data-id="${x.id}">${esc(x.name)}</a></h3><span class="pill ${x.status === "Awarded" ? "ok" : ""}">${esc(x.status)}</span></div>
      <p class="muted small">${x.deadline ? `Deadline ${esc(x.deadline)}${dl !== null && dl >= 0 ? ` · ${dl === 0 ? "today" : dl + " days left"}` : dl < 0 ? " · passed" : ""}` : "No deadline set"}${x.amount ? " · " + esc(x.amount) : ""} · documents ${dn}/${x.docs.length}</p>
      <p class="small ${schCheck(x).cls}">${esc(schCheck(x).t)}</p></article>`; }).join("") || `<div class="card muted">${s.items.length ? "Nothing matches." : "No scholarships yet — add one above after finding it on an official portal."}</div>`}`;
};
function schDetail(x) {
  const c = schCheck(x);
  return `<button class="btn ghost sm" data-act="schBack">← All scholarships</button>` + head("Scholarship", esc(x.name), `<span class="pill">${esc(x.status)}</span>`)
  + `<div class="grid g2"><section class="card"><h3>Status &amp; deadline</h3><form data-submit="schSave" data-id="${x.id}" class="stack"><label class="field">Status<select name="status">${SCH_STATUS.map(t => `<option ${x.status === t ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      <label class="field">Deadline<input type="date" name="deadline" value="${esc(x.deadline)}"></label><label class="field">Official link<input type="url" name="link" value="${esc(x.link)}"></label><label class="field">Notes<textarea name="note" rows="3" maxlength="400">${esc(x.note)}</textarea></label>
      <label class="chk"><input type="checkbox" name="remind" ${x.remind ? "checked" : ""}> Remind me 3 days and 1 day before the deadline</label><div class="row gap"><button class="btn sm">Save</button>${x.link ? `<a class="btn ghost sm" href="${esc(x.link)}" target="_blank" rel="noopener noreferrer">Open official page ↗</a>` : ""}</div></form>
      <p class="small ${c.cls}">${esc(c.t)}</p><button class="btn ghost sm danger" data-act="schDel" data-id="${x.id}">Delete from tracker</button></section>
    <section class="card"><h3>Document checklist (${x.docs.filter(d => d.done).length}/${x.docs.length})</h3><div class="stack">${x.docs.map((d, i) => `<label class="chk"><input type="checkbox" data-change="schDoc" data-id="${x.id}" data-i="${i}" ${d.done ? "checked" : ""}> ${esc(d.t)}</label>`).join("") || "<p class='muted'>No documents listed.</p>"}</div>
      <form data-submit="schDocAdd" data-id="${x.id}" class="row gap"><input name="t" maxlength="100" placeholder="Add a document…" required><button class="btn sm">Add</button></form>
      <small class="muted">Check the official notice for the exact documents. Keep originals safe; upload only on the official portal.</small></section></div>`;
}
function schRemind(x) {          // 3 days and 1 day before, at 9:00, using TEXO's reminders
  S.reminders = S.reminders.filter(r => r.src !== "sch:" + x.id);
  if (!x.remind || !x.deadline || ["Applied", "Awarded", "Not selected"].includes(x.status)) return;
  for (const n of [3, 1]) { const d = addDays(x.deadline, -n); if (d >= today()) S.reminders.push({ id: uid(), title: `Scholarship deadline in ${n} day${n > 1 ? "s" : ""}: ${x.name}`.slice(0, 120), note: "Check your documents and apply on the official portal.", at: d + "T09:00", repeat: "none", done: false, src: "sch:" + x.id }); }
}
Object.assign(ACT, {
  schOpen: el => { UI.schView = el.dataset.id; render(); }, schBack: () => { UI.schView = null; render(); },
  schDel: el => { if (!confirm("Delete this scholarship from your tracker?")) return; const s = SCH(); S.reminders = S.reminders.filter(r => r.src !== "sch:" + el.dataset.id); s.items = s.items.filter(x => x.id !== el.dataset.id); UI.schView = null; save(); render(); },
  schAsk: () => { location.hash = "#/ask"; setTimeout(() => sendChat(`I'm a ${studentDesc()}. What kinds of scholarships should I look for in India, and where? Only tell me about official portals and how to verify a scholarship is genuine. Do not invent specific scholarship names, amounts or deadlines — tell me to confirm on the official site.`), 150); }
});
Object.assign(SUBMIT, {
  schMe: f => { const d = new FormData(f), m = SCH().me; Object.assign(m, { marks: num(d.get("marks"), 0, 100, 0), income: num(d.get("income"), 0, 1e9, 0), cat: str(d.get("cat"), 30), state: str(d.get("state"), 40), course: str(d.get("course"), 60) }); save(); toast("Saved ✓"); render(); },
  schAdd: f => {
    const d = new FormData(f), s = SCH(), name = String(d.get("name") || "").trim(); if (!name) return;
    const x = { id: uid(), name, deadline: d.get("deadline") || "", link: String(d.get("link") || ""), status: "Planning", note: "", amount: String(d.get("amount") || ""), remind: !!d.get("remind"),
      rules: { minMarks: d.get("minMarks"), maxIncome: d.get("maxIncome"), cats: d.get("cats"), state: d.get("state"), course: d.get("course") }, docs: SCH_DOCS.map(t => ({ t, done: false })) };
    s.items.unshift(x); S.sch = s; const clean = SCH().items[0]; schRemind(clean); save(); toast("Added ✓"); render();
  },
  schSave: f => { const d = new FormData(f), x = SCH().items.find(i => i.id === f.dataset.id); if (!x) return; x.status = d.get("status"); x.deadline = d.get("deadline") || ""; x.link = String(d.get("link") || ""); x.note = String(d.get("note") || ""); x.remind = !!d.get("remind"); const c = SCH().items.find(i => i.id === x.id); schRemind(c); save(); toast("Saved ✓"); render(); },
  schDocAdd: f => { const x = SCH().items.find(i => i.id === f.dataset.id), t = String(new FormData(f).get("t") || "").trim(); if (x && t) { x.docs.push({ t: t.slice(0, 100), done: false }); save(); render(); } }
});
document.addEventListener("change", e => {
  const k = e.target.dataset?.change; if (!k || !k.startsWith("sch")) return;
  if (k === "schStatus") { UI.schStatus = e.target.value; render(); }
  if (k === "schDoc") { const x = SCH().items.find(i => i.id === e.target.dataset.id), d = x?.docs[+e.target.dataset.i]; if (d) { d.done = e.target.checked; save(); render(); } }
});
document.addEventListener("input", e => { if (e.target.dataset?.input === "schSearch") { UI.schQ = e.target.value; render(); const i = document.querySelector('[data-input="schSearch"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } });

const _dash2 = PAGES.dashboard;
PAGES.dashboard = () => { const h = _dash2(); if (!S.profile.name) return h; const up = schUpcoming()[0]; if (!up) return h;
  const b = `<a class="banner" href="#/scholar">🎓 <span>Scholarship deadline: <b>${esc(up.name)}</b> · ${daysTo(up.deadline) === 0 ? "today" : daysTo(up.deadline) + " days left"}</span></a>`;
  return h.includes('<div class="grid g3">') ? h.replace('<div class="grid g3">', () => b + '<div class="grid g3">') : h + b; };
