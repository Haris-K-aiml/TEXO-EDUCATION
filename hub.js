/* TEXO – Student Information Hub.
 * TEXO does NOT publish a list of upcoming events, hackathons or courses — those change daily and can't be verified from here.
 * Instead it gives (1) a directory of well-known official/established places to find them, (2) a tracker for the opportunities YOU find,
 * with deadline reminders and a trust check on every link, and (3) a "before you register" checklist. */

ICONS.hub = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>';
NAV.splice(NAV.findIndex(n => n[0] === "scholar"), 0, ["hub", "Info Hub", "hub"]);
NAV_SHORT.hub = "Info Hub";

const HUB_TYPES = ["Course", "Certification", "Hackathon", "Competition", "Event", "Workshop", "Community", "Update"];
const HUB_STATUS = ["Saved", "Registered", "Completed", "Skipped"];
/* [name, what you'll find, url, tag, level]  tag: official = government / university body, platform = well-known organiser, level: both | school | college */
const HUB_SOURCES = {
  "Free courses & certifications": [
    ["NPTEL", "Free IIT/IISc video courses; paid proctored certificate optional", "https://nptel.ac.in", "official", "college"], ["SWAYAM", "Government of India's free online courses (school to PG)", "https://swayam.gov.in", "official", "both"],
    ["Skill India Digital Hub", "Government skilling courses and certificates", "https://www.skillindiadigital.gov.in", "official", "both"], ["DIKSHA", "Government learning content aligned to school curricula", "https://diksha.gov.in", "official", "school"],
    ["freeCodeCamp", "Free coding curriculum with projects and certificates", "https://www.freecodecamp.org", "platform", "both"], ["Harvard CS50", "Free intro to computer science", "https://cs50.harvard.edu", "platform", "both"],
    ["Microsoft Learn", "Free learning paths; paid exams for certificates", "https://learn.microsoft.com/training/", "platform", "college"], ["Google Cloud Skills Boost", "Hands-on cloud labs (some free)", "https://www.cloudskillsboost.google", "platform", "college"],
    ["AWS Skill Builder", "Free digital cloud training", "https://skillbuilder.aws", "platform", "college"], ["Cisco Networking Academy", "Networking and cybersecurity courses", "https://www.netacad.com", "platform", "college"],
    ["Kaggle Learn", "Short free data science courses", "https://www.kaggle.com/learn", "platform", "college"], ["Khan Academy", "Free lessons and practice, maths to science", "https://www.khanacademy.org", "platform", "both"]],
  "Hackathons & competitions": [
    ["Smart India Hackathon", "Government of India's national hackathon for students", "https://www.sih.gov.in", "official", "both"], ["Devpost", "Hackathons from around the world", "https://devpost.com/hackathons", "platform", "college"],
    ["Major League Hacking", "Student hackathon league", "https://mlh.io", "platform", "college"], ["Unstop", "Competitions, hackathons, quizzes in India", "https://unstop.com", "platform", "both"],
    ["Kaggle Competitions", "Data science competitions", "https://www.kaggle.com/competitions", "platform", "college"], ["Codeforces contests", "Competitive programming contests", "https://codeforces.com/contests", "platform", "college"],
    ["CodeChef contests", "Indian competitive programming platform", "https://www.codechef.com/contests", "platform", "both"], ["HackerEarth challenges", "Coding challenges and hackathons", "https://www.hackerearth.com/challenges/", "platform", "college"],
    ["Google Summer of Code", "Paid open-source programme for students", "https://summerofcode.withgoogle.com", "platform", "college"], ["Indian Olympiad programme (HBCSE)", "National science/maths olympiad route", "https://olympiads.hbcse.tifr.res.in", "official", "school"],
    ["Science Olympiad Foundation", "Olympiads for school students", "https://www.sofworld.org", "platform", "school"]],
  "Tech events & workshops": [
    ["Google Developer Groups", "Local tech talks and workshops", "https://gdg.community.dev", "platform", "college"], ["Meetup", "Find local tech and study meetups", "https://www.meetup.com", "platform", "college"],
    ["IEEE Student Branches", "Technical talks, workshops and contests", "https://students.ieee.org", "official", "college"], ["ACM Students", "Computing events and chapters", "https://www.acm.org/membership/student", "platform", "college"],
    ["Hack Club", "Coding clubs and events run by and for teens", "https://hackclub.com", "platform", "school"]],
  "Student communities": [
    ["GitHub Student Developer Pack", "Free tools and credits for verified students", "https://education.github.com/pack", "platform", "college"], ["Women Techmakers", "Community and events for women in tech", "https://www.womentechmakers.com", "platform", "college"],
    ["Stack Overflow", "Ask and answer programming questions", "https://stackoverflow.com", "platform", "college"], ["TEXO Community", "Study groups and teammate search right here", "#/community", "texo", "both"]],
  "Education news & exams": [
    ["Ministry of Education", "National education announcements", "https://www.education.gov.in", "official", "both"], ["UGC", "University notices, regulations, fellowships", "https://www.ugc.gov.in", "official", "college"],
    ["AICTE", "Technical education notices and student schemes", "https://www.aicte-india.org", "official", "college"], ["NTA", "Entrance exam notices (JEE Main, NEET, CUET…)", "https://nta.ac.in", "official", "both"],
    ["CBSE", "Board circulars, syllabus and results", "https://www.cbse.gov.in", "official", "school"], ["PIB (Government press releases)", "Official government announcements", "https://pib.gov.in", "official", "both"]]};
const HUB_OFFICIAL = /(\.|^)(gov\.in|nic\.in|ac\.in|edu\.in|edu|gov)$/i, HUB_SHORT = /^(bit\.ly|tinyurl\.com|t\.co|goo\.gl|t\.me|wa\.me|chat\.whatsapp\.com|rb\.gy|cutt\.ly|is\.gd)$/i;
function hubTrust(link) {            // a quick, honest check — it cannot prove a site is genuine
  let u; try { u = new URL(link); } catch { return { cls: "", t: "No link added." }; }
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  if (!/^https?:$/.test(u.protocol)) return { cls: "warn", t: "Not a web link." };
  if (HUB_SHORT.test(host)) return { cls: "warn", t: "Shortened or chat link — open the organiser's own website instead." };
  if (u.protocol === "http:") return { cls: "warn", t: "Not secure (http) — don't enter personal details." };
  if (HUB_OFFICIAL.test(host)) return { cls: "ok", t: "Government / university domain." };
  const known = Object.values(HUB_SOURCES).flat().some(s => { try { return new URL(s[2]).hostname.replace(/^www\./, "") === host; } catch { return false; } });
  return known ? { cls: "ok", t: "A well-known platform listed in this directory." } : { cls: "", t: "Unknown site — check the organiser's own website, never pay to register, and don't share OTPs." };
}
function HUB() {
  const a = v => Array.isArray(v) ? v : [], h = S.hub && typeof S.hub === "object" && !Array.isArray(S.hub) ? S.hub : (S.hub = {});
  h.items = a(h.items).slice(0, 300).map(x => ({ id: safeId(x.id), title: str(x.title, 120), type: HUB_TYPES.includes(x.type) ? x.type : "Event", link: /^https?:\/\//i.test(String(x.link)) ? str(x.link, 300) : "", date: ISO_DAY.test(String(x.date)) ? x.date : "", status: HUB_STATUS.includes(x.status) ? x.status : "Saved", note: str(x.note, 300), remind: !!x.remind }));
  return h;
}
const hubDays = d => d ? Math.round((new Date(d + "T12:00:00") - new Date(today() + "T12:00:00")) / 864e5) : null;
function hubUpcoming(n = 7) { return HUB().items.filter(x => x.date && ["Saved", "Registered"].includes(x.status) && hubDays(x.date) >= 0 && hubDays(x.date) <= n).sort((a, b) => a.date.localeCompare(b.date)); }
function hubRemind(x) {
  S.reminders = S.reminders.filter(r => r.src !== "hub:" + x.id);
  if (!x.remind || !x.date || !["Saved", "Registered"].includes(x.status)) return;
  for (const n of [3, 1]) { const d = addDays(x.date, -n); if (d >= today()) S.reminders.push({ id: uid(), title: `${x.type} in ${n} day${n > 1 ? "s" : ""}: ${x.title}`.slice(0, 120), note: "From Info Hub — check the organiser's official page for the latest details.", at: d + "T09:00", repeat: "none", done: false, src: "hub:" + x.id }); }
}
const HUB_CHECK = ["Is it announced on the organiser's own official website (not just a forward or a post)?", "Is it free? A registration fee for a genuine hackathon or course is rare — never pay to “get selected”.", "Does the page show a real organiser, deadline and rules?", "Are you asked for OTPs, bank or card details, or Aadhaar upload? Genuine events don't need them to register.", "Does the certificate or prize claim look too good (“100% job guarantee”)? Be careful.", "Can you find the same event on the organiser's verified social page or college notice board?"];

UI.hubTab = "find"; UI.hubQ = "";
PAGES.hub = () => {
  const up = hubUpcoming(14), tabs = [["find", "Where to find things"], ["mine", "My saved items"], ["verify", "Before you register"]];
  return head("Info Hub", "Opportunities, without the noise", "")
  + `<div class="callout">TEXO does <b>not</b> publish an events list — dates change daily and can't be verified from here. This hub points you to trusted places to look, tracks what <b>you</b> pick, and reminds you before the deadline.</div>
  ${up.length ? `<div class="card"><h3>⏰ Coming up (next 14 days)</h3><ul class="list">${up.map(x => `<li><span class="small"><b>${esc(x.title)}</b> · ${esc(x.type)} · ${esc(x.date)}</span><span class="pill ${hubDays(x.date) <= 3 ? "warn" : ""}">${hubDays(x.date) === 0 ? "today" : hubDays(x.date) + " d"}</span></li>`).join("")}</ul></div>` : ""}
  <div class="seg wrapseg" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${UI.hubTab === k}" class="${UI.hubTab === k ? "active" : ""}" data-act="hubTab" data-v="${k}">${l}</button>`).join("")}</div><div class="cbody">${UI.hubTab === "find" ? hubFind() : UI.hubTab === "mine" ? hubMine() : hubVerify()}</div>`;
};
function hubFind() {
  const q = UI.hubQ.toLowerCase(), school = isSchool(), lvl = school ? "school" : "college";
  const rows = Object.entries(HUB_SOURCES).map(([cat, list]) => [cat, list.filter(s => (s[4] === "both" || s[4] === lvl) && (!q || (s[0] + " " + s[1] + " " + cat).toLowerCase().includes(q)))]).filter(r => r[1].length);
  return `<div class="row gap wrap"><input type="search" class="tsearch" placeholder="Search sources (e.g. hackathon, NPTEL, exam)…" value="${esc(UI.hubQ)}" data-input="hubSearch" aria-label="Search sources"></div>
  <p class="small muted">Showing places suited to a ${school ? "school" : "college"} student. “Official” = government or university body. Also see <a href="#/scholar">Scholarships</a>, <a href="#/intern">Internships</a> and the <a href="#/community">Community</a> board (Hackathons and Internships categories).</p>
  ${rows.map(([cat, list]) => `<section class="card"><h3>${esc(cat)}</h3><div class="grid g2">${list.map(s => `<div class="hubsrc"><b>${esc(s[0])}</b> <span class="pill ${s[3] === "official" ? "ok" : ""}">${s[3] === "official" ? "official" : s[3] === "texo" ? "in TEXO" : "platform"}</span><p class="small muted">${esc(s[1])}</p><div class="row gap wrap">${s[2].startsWith("#") ? `<a class="btn ghost sm" href="${s[2]}">Open</a>` : `<a class="btn ghost sm" href="${s[2]}" target="_blank" rel="noopener noreferrer">Visit ↗</a><button class="btn ghost sm" data-act="hubPrefill" data-t="${esc(s[0])}" data-l="${esc(s[2])}">+ Save</button>`}</div></div>`).join("")}</div></section>`).join("") || "<div class='card muted'>Nothing matches.</div>"}`;
}
function hubMine() {
  const items = HUB().items.filter(x => (!UI.hubType || x.type === UI.hubType) && (!UI.hubStatus || x.status === UI.hubStatus)).sort((a, b) => (a.date || "9").localeCompare(b.date || "9")), p = UI.hubPre || {};
  return `<section class="card"><h3>Save something you found</h3><form data-submit="hubAdd" class="stack"><div class="row gap wrap"><label class="field">Title<input name="title" required maxlength="120" value="${esc(p.t || "")}" placeholder="Name as on the organiser's page"></label><label class="field narrow">Type<select name="type">${HUB_TYPES.map(t => `<option>${t}</option>`).join("")}</select></label><label class="field narrow">Date / deadline<input type="date" name="date"></label></div>
    <label class="field">Official link<input type="url" name="link" placeholder="https://…" value="${esc(p.l || "")}"></label><label class="chk"><input type="checkbox" name="remind" checked> Remind me 3 days and 1 day before</label><button class="btn sm">Save</button></form></section>
  <div class="row gap wrap"><select data-change="hubType" aria-label="Filter by type"><option value="">All types</option>${HUB_TYPES.map(t => `<option ${UI.hubType === t ? "selected" : ""}>${t}</option>`).join("")}</select><select data-change="hubStatus" aria-label="Filter by status"><option value="">All statuses</option>${HUB_STATUS.map(t => `<option ${UI.hubStatus === t ? "selected" : ""}>${t}</option>`).join("")}</select></div>
  ${items.map(x => { const tr = hubTrust(x.link), dn = hubDays(x.date); return `<article class="card"><div class="row gap wrap between"><h3>${esc(x.title)}</h3><span class="pill">${esc(x.type)}</span></div>
    <p class="muted small">${x.date ? `${esc(x.date)}${dn !== null && dn >= 0 ? ` · ${dn === 0 ? "today" : dn + " days left"}` : dn < 0 ? " · passed" : ""}` : "No date"}</p>${x.link ? `<p class="small ${tr.cls}">${tr.cls === "ok" ? "✓" : tr.cls === "warn" ? "⚠️" : "ℹ️"} ${esc(tr.t)}</p>` : ""}
    <div class="row gap wrap"><select data-change="hubSet" data-id="${x.id}" aria-label="Status of ${esc(x.title)}">${HUB_STATUS.map(s => `<option ${x.status === s ? "selected" : ""}>${s}</option>`).join("")}</select>${x.link ? `<a class="btn ghost sm" href="${esc(x.link)}" target="_blank" rel="noopener noreferrer">Open ↗</a>` : ""}<button class="btn ghost sm" data-act="hubDel" data-id="${x.id}" aria-label="Delete ${esc(x.title)}">🗑</button></div></article>`; }).join("") || "<div class='card muted'>Nothing saved yet — use “+ Save” on a source, or add what you found.</div>"}`;
}
function hubVerify() {
  return `<section class="card"><h3>Before you register — 6 quick checks</h3><ol class="list">${HUB_CHECK.map(t => `<li><span class="small">${esc(t)}</span></li>`).join("")}</ol>
  <p class="small">Got a suspicious message? Paste it into the <a href="#/roadmap">scam checker</a>. Free to learn ≠ free certificate: many courses are free to study but charge for the certificate or proctored exam — check before you start.</p>
  <button class="btn ghost sm" data-act="hubAsk">✨ Ask TEXO how to pick the right hackathon or course for me</button></section>`;
}
Object.assign(ACT, {
  hubTab: el => { UI.hubTab = el.dataset.v; render(); },
  hubPrefill: el => { UI.hubPre = { t: el.dataset.t, l: el.dataset.l }; UI.hubTab = "mine"; render(); window.scrollTo(0, 0); },
  hubDel: el => { const h = HUB(); S.reminders = S.reminders.filter(r => r.src !== "hub:" + el.dataset.id); h.items = h.items.filter(x => x.id !== el.dataset.id); S.hub = h; save(); render(); },
  hubAsk: () => { location.hash = "#/ask"; setTimeout(() => sendChat(`I'm a ${studentDesc()}. How do I choose which hackathons, free courses and certifications are worth my time, and how do I check they are genuine? Give a short step-by-step method. Don't invent specific events, dates or links — tell me which official websites to check.`), 150); }
});
Object.assign(SUBMIT, {
  hubAdd: f => {
    const d = new FormData(f), h = HUB(); h.items.unshift({ id: uid(), title: String(d.get("title") || "").trim(), type: d.get("type"), link: String(d.get("link") || ""), date: d.get("date") || "", status: "Saved", note: "", remind: !!d.get("remind") }); S.hub = h;
    const x = HUB().items[0]; hubRemind(x); UI.hubPre = null; save(); toast("Saved ✓"); render();
  }
});
document.addEventListener("change", e => {
  const k = e.target.dataset?.change; if (!k || !k.startsWith("hub")) return;
  if (k === "hubType") { UI.hubType = e.target.value; render(); } if (k === "hubStatus") { UI.hubStatus = e.target.value; render(); }
  if (k === "hubSet") { const h = HUB(), x = h.items.find(i => i.id === e.target.dataset.id); if (x) { x.status = e.target.value; S.hub = h; hubRemind(HUB().items.find(i => i.id === x.id)); save(); render(); } }
});
document.addEventListener("input", e => { if (e.target.dataset?.input === "hubSearch") { UI.hubQ = e.target.value; render(); const i = document.querySelector('[data-input="hubSearch"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } });
const _dash4 = PAGES.dashboard;
PAGES.dashboard = () => { const h = _dash4(); if (!S.profile.name) return h; const up = hubUpcoming(7)[0]; if (!up) return h;
  const b = `<a class="banner" href="#/hub">🌐 <span>${esc(up.type)}: <b>${esc(up.title)}</b> · ${hubDays(up.date) === 0 ? "today" : hubDays(up.date) + " days left"}</span></a>`;
  return h.includes('<div class="grid g3">') ? h.replace('<div class="grid g3">', () => b + '<div class="grid g3">') : h + b; };

/* Home: quick links to every newer page (the first row of cards only covers the original five) */
const _dash5 = PAGES.dashboard;
PAGES.dashboard = () => {
  const h = _dash5(); if (!S.profile.name) return h;
  const ids = ["life", "ready", "intern", "scholar", "hub", "skills", "comm", "community"], grid = `<nav class="toolgrid" aria-label="More tools">${ids.map(id => { const n = NAV.find(x => x[0] === id); return n ? `<a href="#/${id}">${icon(n[2])}<span>${esc(navLabel(id, n[1]))}</span></a>` : ""; }).join("")}</nav>`;
  return h.includes('<div class="grid g3">') ? h.replace('<div class="grid g3">', () => grid + '<div class="grid g3">') : h + grid;
};

/* Home: keep the first screen simple — the extra dashboard (life score, quick links, journal) opens with "More" */
const _dash6 = PAGES.dashboard;
ACT.homeMore = () => { localStorage.setItem("texo_home_more", localStorage.getItem("texo_home_more") === "1" ? "0" : "1"); render(); };
PAGES.dashboard = () => {
  let h = _dash6(); if (!S.profile.name) return h;
  const pull = re => { const m = h.match(re); if (!m) return ""; h = h.replace(m[0], () => ""); return m[0]; };
  const extras = pull(/<a class="card lifecard"[\s\S]*?<\/a>/) + pull(/<nav class="toolgrid"[\s\S]*?<\/nav>/) + pull(/<section class="card journal">[\s\S]*?<\/section>/), open = localStorage.getItem("texo_home_more") === "1";
  const block = `<div class="homemore"><button class="btn ghost morebtn" data-act="homeMore" aria-expanded="${open}">${open ? "Show less ▲" : "More ▼ — progress, quick links &amp; journal"}</button>${open ? `<div class="moreextra">${extras}</div>` : ""}</div>`;
  return h.includes('<div class="grid g3">') ? h.replace('<div class="grid g3">', () => block + '<div class="grid g3">') : h + block;
};
