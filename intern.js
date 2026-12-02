/* TEXO – Internship tracker driven by your resume.
 * TEXO holds NO internship listings (they change daily and must come from the real company/portal). Instead it:
 *  1) reads your resume (PDF / photo / pasted text) and finds the skills you actually list,
 *  2) works out which domains you fit and what is missing,
 *  3) builds search links to real portals for those domains,
 *  4) tracks every internship you apply to, compares each one's required skills with your resume, and checks offers for scams. */

ICONS.intern = '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>';
NAV.splice(NAV.findIndex(n => n[0] === "scholar"), 0, ["intern", "Internships", "intern"]);
NAV_SHORT.intern = "Internships";

/* skill → regex that finds it in resume text */
const INT_SKILLS = {
  python: /\bpython\b/i, java: /\bjava\b(?!\s*script)/i, javascript: /\bjava\s?script\b|\bjs\b|\bnode\.?js\b/i, typescript: /\btypescript\b/i, "c/c++": /\bc\+\+|\bc\s*(?:\/|,|programming|language)|\bembedded c\b/i, sql: /\bsql\b|mysql|postgres|sqlite/i,
  html: /\bhtml5?\b/i, css: /\bcss3?\b|tailwind|bootstrap/i, react: /\breact(?:\.?js)?\b/i, angular: /\bangular\b/i, "node.js": /\bnode\.?js\b|express\.?js/i, django: /\bdjango\b|\bflask\b|fastapi/i,
  git: /\bgit\b|github|gitlab/i, linux: /\blinux\b|ubuntu|bash/i, docker: /\bdocker\b|kubernetes|\bk8s\b/i, aws: /\baws\b|azure|\bgcp\b|google cloud/i, "machine learning": /machine learning|\bml\b|scikit|sklearn/i,
  "deep learning": /deep learning|tensorflow|pytorch|keras|neural/i, "data analysis": /data analy|pandas|numpy|excel|power ?bi|tableau/i, nlp: /\bnlp\b|natural language/i, "computer vision": /computer vision|opencv/i,
  android: /\bandroid\b|kotlin/i, flutter: /\bflutter\b|react native|dart\b/i, arduino: /arduino|raspberry|esp32|iot\b|microcontroller/i, networking: /networking|\btcp\b|cisco|\bccna\b/i,
  security: /cyber|security|penetration|owasp|ethical hack|kali/i, figma: /\bfigma\b|ui\/?ux|adobe xd|wireframe/i, photoshop: /photoshop|illustrator|canva|premiere/i,
  communication: /communicat|public speaking|presentation/i, "content writing": /content writ|copywrit|blog|seo\b/i, marketing: /marketing|social media|campaign/i, accounting: /accounting|tally|gst|financial|bookkeeping/i,
  teamwork: /team ?work|team player|collaborat|volunteer|club|lead(?:er)?\b/i, "problem solving": /problem[- ]solving|leetcode|hackerrank|codechef|competitive programming|dsa|data structures/i };
const INT_DOMAINS = {
  web: ["Web Development", ["html", "css", "javascript", "react", "git", "node.js", "sql"], "web development"],
  python: ["Python / Backend", ["python", "django", "sql", "git", "linux", "problem solving"], "python developer"],
  data: ["Data Analytics", ["python", "sql", "data analysis", "communication"], "data analyst"],
  ai: ["AI / Machine Learning", ["python", "machine learning", "deep learning", "data analysis", "nlp", "computer vision"], "machine learning"],
  app: ["Mobile Apps", ["android", "flutter", "java", "git", "figma"], "android developer"],
  cloud: ["Cloud / DevOps", ["linux", "docker", "aws", "git", "networking", "python"], "devops"],
  sec: ["Cybersecurity", ["security", "networking", "linux", "python"], "cyber security"],
  embed: ["Embedded / IoT", ["c/c++", "arduino", "python", "networking"], "embedded systems"],
  design: ["UI/UX & Design", ["figma", "photoshop", "html", "css", "communication"], "ui ux design"],
  biz: ["Marketing & Content", ["marketing", "content writing", "communication", "data analysis", "photoshop"], "digital marketing"],
  fin: ["Finance & Accounts", ["accounting", "data analysis", "communication"], "finance"]};
const INT_STATUS = ["Saved", "Applied", "Online test", "Interview", "Offer", "Rejected"];
const INT_MODES = ["Remote", "Hybrid", "On-site"];

function INT() {
  const a = v => Array.isArray(v) ? v : [], l = S.intern && typeof S.intern === "object" ? S.intern : (S.intern = {});
  l.skills = a(l.skills).map(x => str(x, 30).toLowerCase()).filter(x => x in INT_SKILLS).filter((x, i, arr) => arr.indexOf(x) === i);
  l.resumeAt = ISO_DAY.test(String(l.resumeAt)) ? l.resumeAt : ""; l.mode = INT_MODES.includes(l.mode) ? l.mode : "";
  l.items = a(l.items).slice(0, 300).map(x => ({ id: safeId(x.id), company: str(x.company, 80), role: str(x.role, 80), link: /^https?:\/\//i.test(String(x.link)) ? str(x.link, 300) : "", status: INT_STATUS.includes(x.status) ? x.status : "Saved",
    mode: INT_MODES.includes(x.mode) ? x.mode : "", stipend: str(x.stipend, 40), req: a(x.req).map(s => str(s, 30).toLowerCase()).filter(Boolean).slice(0, 20), applied: ISO_DAY.test(String(x.applied)) ? x.applied : "",
    follow: ISO_DAY.test(String(x.follow)) ? x.follow : "", note: str(x.note, 500), scam: ["low", "medium", "high"].includes(x.scam) ? x.scam : "" }));
  return l;
}
const intSkillsIn = text => Object.keys(INT_SKILLS).filter(k => INT_SKILLS[k].test(text));
function intFit(req, have = INT().skills) {      // how much of a role's required skills your resume covers
  const r = req.map(s => s.toLowerCase().trim()).filter(Boolean); if (!r.length) return null;
  const hit = r.filter(s => have.some(h => h === s || s.includes(h) || h.includes(s)));
  return { pct: Math.round(hit.length / r.length * 100), have: hit, missing: r.filter(s => !hit.includes(s)) };
}
function intDomains(have = INT().skills) {
  return Object.entries(INT_DOMAINS).map(([k, [label, need, q]]) => { const hit = need.filter(s => have.includes(s)); return { k, label, q, pct: Math.round(hit.length / need.length * 100), have: hit, missing: need.filter(s => !have.includes(s)) }; })
    .sort((a, b) => b.pct - a.pct || a.label.localeCompare(b.label));
}
const enc = encodeURIComponent;
function intLinks(d, mode) {       // search pages on real portals — TEXO never invents a listing
  const q = `${d.q} internship`, m = mode ? ` ${mode.toLowerCase()}` : "";
  return [["Internshala", `https://www.google.com/search?q=${enc(`site:internshala.com ${d.q} internship${m}`)}`], ["LinkedIn Jobs", `https://www.linkedin.com/jobs/search/?keywords=${enc(q)}&f_E=1${mode === "Remote" ? "&f_WT=2" : ""}`],
    ["Indeed India", `https://in.indeed.com/jobs?q=${enc(q)}`], ["Google (fresher friendly)", `https://www.google.com/search?q=${enc(`${d.q} internship for freshers${m} stipend`)}`], ["AICTE Internship Portal", "https://internship.aicte-india.org"]];
}
function intakeResume(text) {
  const l = INT(), found = intSkillsIn(String(text || "")); l.skills = found; l.resumeAt = today(); save(); return found;
}
/* any resume you upload anywhere in TEXO (Interview Coach) feeds this page too */
const _hr = handleResumeFile;
handleResumeFile = async f => { await _hr(f); if (UI.resume) intakeResume(UI.resume); };

UI.intText = "";
PAGES.intern = () => {
  const l = INT(), have = l.skills, doms = intDomains(have), top = doms.filter(d => d.pct > 0).slice(0, 3), fn = INT_STATUS.map(s => [s, l.items.filter(x => x.status === s).length]);
  const q = (UI.intQ || "").toLowerCase(), list = l.items.filter(x => (!UI.intStatus || x.status === UI.intStatus) && (!q || (x.company + " " + x.role).toLowerCase().includes(q)));
  const due = l.items.filter(x => x.follow && x.follow <= addDays(today(), 3) && !["Offer", "Rejected"].includes(x.status));
  return head("Internships", "Find and track internships that fit your resume", "")
  + `<div class="callout">TEXO does <b>not</b> list internships — openings change daily, so you should always apply on the company's or portal's own page. TEXO reads <b>your resume</b>, shows which domains fit you, opens real search pages for them, and tracks your applications. <b>Never pay a fee, "security deposit" or buy a kit to get an internship.</b></div>
  <div class="grid g2"><section class="card"><h3>1 · Your resume</h3>
    <label class="file">${icon("upload")}<span>Upload a PDF or photo of your resume</span><input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" data-change="resumeFile"></label>
    ${UI.resumeStatus ? `<p class="small status" role="status">${esc(UI.resumeStatus)}</p>` : ""}
    <p class="muted small">…or paste its text:</p><form data-submit="intPaste" class="stack"><textarea name="t" rows="5" maxlength="20000" placeholder="Paste your resume text here">${esc(UI.intText)}</textarea><button class="btn sm">Find my skills</button></form>
    <small class="muted">Only the list of skills found is saved, on this device. Photos and scanned PDFs need a free Gemini key.</small></section>
  <section class="card"><h3>Skills found${l.resumeAt ? ` <small class="muted">(${esc(l.resumeAt)})</small>` : ""}</h3>${have.length ? `<div>${have.map(s => `<span class="pill ok">${esc(s)}</span>`).join(" ")}</div>` : "<p class='muted'>Upload or paste your resume to see your skills.</p>"}
    <form data-submit="intSkills" class="row gap"><select name="s" aria-label="Add a skill">${Object.keys(INT_SKILLS).filter(k => !have.includes(k)).map(k => `<option>${esc(k)}</option>`).join("")}</select><button class="btn ghost sm">+ Add</button>${have.length ? `<button type="button" class="btn ghost sm" data-act="intClearSkills">Clear</button>` : ""}</form>
    <small class="muted">Missing something your resume does mention? Add it. Remove a wrong one in the tracker settings below.</small></section></div>
  ${have.length ? `<section class="card"><h3>2 · Best-fit domains</h3><div class="row gap wrap"><label class="field narrow">Work mode<select data-change="intMode"><option value="">Any</option>${INT_MODES.map(m => `<option ${l.mode === m ? "selected" : ""}>${m}</option>`).join("")}</select></label></div>
    ${(top.length ? top : doms.slice(0, 2)).map(d => `<div class="lrow"><div class="lhead"><span><b>${esc(d.label)}</b></span><b>${d.pct}% match</b></div><div class="lbar"><i style="width:${d.pct}%"></i></div>
      <p class="small">${d.missing.length ? `To fit better, add: <b>${d.missing.map(esc).join(", ")}</b> (a small project or free course, then list it on your resume).` : "You list every core skill for this domain 🎉"}</p>
      <div class="row gap wrap">${intLinks(d, l.mode).map(([n, u]) => `<a class="btn ghost sm" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(n)} ↗</a>`).join("")}</div></div>`).join("")}
    <button class="btn ghost sm" data-act="intAsk">✨ Ask TEXO how to improve my resume for ${esc((top[0] || doms[0]).label)}</button></section>` : ""}
  <section class="card"><h3>3 · Add an internship you found</h3><form data-submit="intAdd" class="stack"><div class="row gap wrap"><label class="field">Company<input name="company" required maxlength="80"></label><label class="field">Role<input name="role" required maxlength="80"></label></div>
    <label class="field">Link to the official posting<input type="url" name="link" placeholder="https://…"></label>
    <div class="row gap wrap"><label class="field narrow">Mode<select name="mode"><option value="">–</option>${INT_MODES.map(m => `<option>${m}</option>`).join("")}</select></label><label class="field narrow">Stipend<input name="stipend" maxlength="40" placeholder="₹8,000 / month or Unpaid"></label>
      <label class="field">Required skills (comma separated, from the posting)<input name="req" placeholder="python, sql, communication"></label></div>
    <label class="field">Paste the posting or offer message to check for scams (optional)<textarea name="offer" rows="3" maxlength="6000"></textarea></label><button class="btn sm">Add to tracker</button></form></section>
  ${due.length ? `<div class="card"><h3>📌 Follow up now</h3><ul class="list">${due.map(x => `<li><span class="small"><b>${esc(x.company)}</b> — ${esc(x.role)} (${esc(x.follow)})</span></li>`).join("")}</ul></div>` : ""}
  <section class="card"><h3>My applications</h3><div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(90px,1fr))">${fn.map(([s, n]) => `<div><b>${n}</b><small>${s}</small></div>`).join("")}</div>
    <div class="row gap wrap"><input type="search" class="tsearch" placeholder="Search…" value="${esc(UI.intQ || "")}" data-input="intSearch" aria-label="Search internships"><select data-change="intStatus" aria-label="Filter by status"><option value="">All</option>${INT_STATUS.map(s => `<option ${UI.intStatus === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
    ${list.map(intCard).join("") || `<p class="muted">${l.items.length ? "Nothing matches." : "Nothing tracked yet."}</p>`}</section>`;
};
function intCard(x) {
  const f = intFit(x.req), open = UI.intOpen === x.id;
  return `<article class="card"><div class="row gap wrap between"><h3>${esc(x.role)} <small class="muted">· ${esc(x.company)}</small></h3><span class="pill ${x.status === "Offer" ? "ok" : x.status === "Rejected" ? "warn" : ""}">${esc(x.status)}</span></div>
  <p class="muted small">${[x.mode, x.stipend, x.applied ? "applied " + x.applied : ""].filter(Boolean).map(esc).join(" · ")}</p>
  ${x.scam && x.scam !== "low" ? `<p class="warn small">⚠️ Scam check: ${x.scam === "high" ? "HIGH risk — do not pay or share documents" : "be careful — verify the company independently"}.</p>` : x.scam === "low" ? `<p class="small ok">✓ No common scam signs found (still verify on the company's own website).</p>` : ""}
  ${f ? `<div class="lrow"><div class="lhead"><span>Resume fit</span><b>${f.pct}%</b></div><div class="lbar"><i style="width:${f.pct}%"></i></div>${f.missing.length ? `<small class="muted">Missing from your resume: ${f.missing.map(esc).join(", ")}</small>` : ""}</div>` : "<p class='muted small'>Add the required skills to see how well your resume fits.</p>"}
  <div class="row gap wrap"><button class="btn ghost sm" data-act="intToggle" data-id="${x.id}">${open ? "Close" : "Update"}</button>${x.link ? `<a class="btn ghost sm" href="${esc(x.link)}" target="_blank" rel="noopener noreferrer">Official page ↗</a>` : ""}<button class="btn ghost sm" data-act="intTailor" data-id="${x.id}">✨ Tailor my resume</button></div>
  ${open ? `<form data-submit="intSave" data-id="${x.id}" class="stack"><div class="row gap wrap"><label class="field narrow">Status<select name="status">${INT_STATUS.map(s => `<option ${x.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></label><label class="field narrow">Applied on<input type="date" name="applied" value="${esc(x.applied)}"></label><label class="field narrow">Follow up on<input type="date" name="follow" value="${esc(x.follow)}"></label></div>
    <label class="field">Required skills<input name="req" value="${esc(x.req.join(", "))}"></label><label class="field">Notes<textarea name="note" rows="2" maxlength="500">${esc(x.note)}</textarea></label><div class="row gap"><button class="btn sm">Save</button><button type="button" class="btn ghost sm danger" data-act="intDel" data-id="${x.id}">Delete</button></div></form>` : ""}</article>`;
}
function intRemind(x) {
  S.reminders = S.reminders.filter(r => r.src !== "int:" + x.id);
  if (x.follow && x.follow >= today() && !["Offer", "Rejected"].includes(x.status)) S.reminders.push({ id: uid(), title: `Follow up: ${x.role} at ${x.company}`.slice(0, 120), note: "Send a short, polite follow-up email.", at: x.follow + "T10:00", repeat: "none", done: false, src: "int:" + x.id });
}
const intFind = id => INT().items.find(i => i.id === id);
Object.assign(ACT, {
  intToggle: el => { UI.intOpen = UI.intOpen === el.dataset.id ? null : el.dataset.id; render(); },
  intClearSkills: () => { INT().skills = []; save(); render(); },
  intDel: el => { if (!confirm("Delete this application?")) return; const l = INT(); S.reminders = S.reminders.filter(r => r.src !== "int:" + el.dataset.id); l.items = l.items.filter(x => x.id !== el.dataset.id); UI.intOpen = null; save(); render(); },
  intAsk: () => { const d = intDomains()[0]; location.hash = "#/ask"; setTimeout(() => sendChat(`I'm a ${studentDesc()} aiming for ${d.label} internships. My resume lists these skills: ${INT().skills.join(", ")}. Missing for this domain: ${d.missing.join(", ") || "nothing major"}. Give me a 3-week plan to close the gaps with free resources and 2 beginner projects, and tell me how to word them on my resume. Don't invent internships or companies.`), 150); },
  intTailor: el => { const x = intFind(el.dataset.id); if (!x) return; location.hash = "#/ask"; setTimeout(() => sendChat(`Help me tailor my resume for the ${x.role} internship at ${x.company}. The posting asks for: ${x.req.join(", ") || "(not listed)"}. My resume lists: ${INT().skills.join(", ")}. Suggest what to emphasise, what to add, and 3 example bullet points I could honestly write if I do a small project. Never suggest claiming skills I don't have.`), 150); }
});
Object.assign(SUBMIT, {
  intPaste: f => { UI.intText = String(new FormData(f).get("t") || ""); if (UI.intText.trim().length < 40) return toast("Paste more of your resume first."); const n = intakeResume(UI.intText).length; toast(n ? `Found ${n} skills ✓` : "No known skills found — add them manually."); render(); },
  intSkills: f => { const s = new FormData(f).get("s"); if (s) { INT().skills.push(String(s)); save(); render(); } },
  intAdd: f => {
    const d = new FormData(f), l = INT(), req = String(d.get("req") || "").split(",").map(s => s.trim()).filter(Boolean), offer = String(d.get("offer") || "");
    l.items.unshift({ id: uid(), company: String(d.get("company") || "").trim(), role: String(d.get("role") || "").trim(), link: String(d.get("link") || ""), status: "Saved", mode: d.get("mode") || "", stipend: String(d.get("stipend") || ""), req, applied: "", follow: "", note: "", scam: offer.trim().length > 20 ? scamCheck(offer).level : "" });
    save(); toast("Added ✓"); render();
  },
  intSave: f => {
    const d = new FormData(f), x = intFind(f.dataset.id); if (!x) return; const was = x.status;
    x.status = d.get("status"); x.applied = d.get("applied") || (x.status === "Applied" && !x.applied ? today() : ""); x.follow = d.get("follow") || ""; x.note = String(d.get("note") || ""); x.req = String(d.get("req") || "").split(",").map(s => s.trim()).filter(Boolean);
    const k = INT().items.find(i => i.id === x.id); intRemind(k);
    if (was !== k.status && k.status === "Applied") toast("Good luck! 🍀 Set a follow-up date to remember to check back."); else toast("Saved ✓"); save(); render();
  }
});
document.addEventListener("change", e => {
  const k = e.target.dataset?.change; if (k === "intStatus") { UI.intStatus = e.target.value; render(); } if (k === "intMode") { INT().mode = e.target.value; save(); render(); }
});
document.addEventListener("input", e => { if (e.target.dataset?.input === "intSearch") { UI.intQ = e.target.value; render(); const i = document.querySelector('[data-input="intSearch"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } });
