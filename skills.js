/* TEXO – Skill Gap Analyzer: rate your skills, compare with a target domain, get a learning roadmap, practice sites, project ideas,
 * and watch the gap shrink. Domain skill lists are TEXO's own simplified view of fresher requirements — real job posts vary, so always check the posting. */

ICONS.skills = '<path d="M4 20h16M6 16l4-5 3 3 5-7"/><circle cx="18" cy="7" r="1.5"/>';
NAV.splice(NAV.findIndex(n => n[0] === "intern"), 0, ["skills", "Skill Gap", "skills"]);
NAV_SHORT.skills = "Skill Gap";

const SG_LEVELS = ["Not yet", "Basics", "Can build", "Confident"], SG_NEED = 2;
const SG_PROJECTS = {
  web: ["Personal portfolio site (HTML/CSS) — deploy it free on GitHub Pages", "To-do app with React and local storage", "Weather app using a free public API", "Blog or notes app with a Node.js + SQL backend"],
  python: ["Command-line expense tracker", "Web scraper that saves results to a SQL database (respect robots.txt)", "REST API with Flask/FastAPI and tests", "Quiz app with user accounts"],
  data: ["Clean and analyse a public dataset (Kaggle / data.gov.in) and write 5 findings", "Excel/Power BI dashboard for a small business case", "SQL queries on a sample database with a short report"],
  ai: ["Spam / sentiment classifier with scikit-learn", "Image classifier with a pre-trained model", "Simple chatbot with retrieval over your own notes"],
  app: ["Notes app with local storage", "Quiz app with scores history", "Expense tracker with charts"],
  cloud: ["Dockerise one of your own apps", "Deploy a small app on a free cloud tier with a CI pipeline", "Set up a Linux server (VM) with SSH keys and a firewall"],
  sec: ["Home-lab: practise on intentionally vulnerable apps (DVWA) you set up yourself", "Write a password-strength checker", "Document 5 OWASP Top 10 issues with examples"],
  embed: ["Arduino sensor logger with a display", "Home automation with ESP32 and a web page", "Line-follower or obstacle-avoiding robot"],
  design: ["Redesign a real app screen in Figma and explain your choices", "Design system mini-kit (colours, type, buttons)", "Case study: improve a college website's UX"],
  biz: ["Run a 4-week social page for a college club and report the numbers", "Write 3 blog posts with SEO basics", "Plan a small campaign with a budget and success measures"],
  fin: ["Build a personal budget model in Excel", "Analyse a listed company's public annual report", "GST invoice and ledger practice file in Tally"]};
const SG_PRACTICE = { code: [["LeetCode", "https://leetcode.com/problemset/"], ["HackerRank", "https://www.hackerrank.com/domains/tutorials/10-days-of-javascript"], ["CodeChef practice", "https://www.codechef.com/practice"], ["GeeksforGeeks", "https://www.geeksforgeeks.org/explore"]],
  data: [["Kaggle Learn", "https://www.kaggle.com/learn"], ["SQLBolt (SQL)", "https://sqlbolt.com"]], web: [["freeCodeCamp", "https://www.freecodecamp.org/learn"], ["The Odin Project", "https://www.theodinproject.com"]], sec: [["TryHackMe (free rooms)", "https://tryhackme.com"], ["OverTheWire", "https://overthewire.org/wargames/"]] };
const SG_TECH = new Set(["python", "java", "javascript", "typescript", "c/c++", "sql", "html", "css", "react", "angular", "node.js", "django", "git", "linux", "docker", "aws", "machine learning", "deep learning", "data analysis", "nlp", "computer vision", "android", "flutter", "arduino", "networking", "security", "figma", "photoshop"]);

function SG() {
  const l = S.sg && typeof S.sg === "object" && !Array.isArray(S.sg) ? S.sg : (S.sg = {});
  l.target = l.target in INT_DOMAINS ? l.target : "web";
  l.lv = l.lv && typeof l.lv === "object" ? Object.fromEntries(Object.entries(l.lv).filter(([k]) => k in INT_SKILLS).map(([k, v]) => [k, num(v, 0, 3, 0)])) : {};
  l.snaps = l.snaps && typeof l.snaps === "object" ? Object.fromEntries(Object.entries(l.snaps).filter(([k, v]) => ISO_DAY.test(k) && Number.isFinite(+v)).map(([k, v]) => [k, num(v, 0, 100, 0)]).slice(-90)) : {};
  l.seeded = !!l.seeded;
  if (!l.seeded) { for (const s of INT().skills) if (!(s in l.lv)) l.lv[s] = 1; l.seeded = true; }       // skills found in your resume start at "Basics"; you set the real level
  return l;
}
function sgAnalyse(target = SG().target, lv = SG().lv) {
  const need = INT_DOMAINS[target][1], rows = need.map(s => ({ skill: s, level: lv[s] || 0, gap: Math.max(0, SG_NEED - (lv[s] || 0)) }));
  const score = Math.round(rows.reduce((a, r) => a + Math.min(r.level, SG_NEED), 0) / (need.length * SG_NEED) * 100);
  return { label: INT_DOMAINS[target][0], score, rows, gaps: rows.filter(r => r.gap > 0).sort((a, b) => b.gap - a.gap || need.indexOf(a.skill) - need.indexOf(b.skill)) };
}
function sgSnapshot() { const l = SG(), s = sgAnalyse().score; if (l.snaps[today()] !== s) { l.snaps[today()] = s; S.sg = l; save(); } }
const sgLinks = skill => [["freeCodeCamp / free courses", `https://www.google.com/search?q=${encodeURIComponent(`${skill} tutorial for beginners free`)}`], ["YouTube", `https://www.youtube.com/results?search_query=${encodeURIComponent(skill + " for beginners")}`], ["NPTEL / university", `https://www.google.com/search?q=${encodeURIComponent(`site:nptel.ac.in ${skill}`)}`]];

UI.sgOpen = null;
PAGES.skills = () => {
  const l = SG(), a = sgAnalyse(); sgSnapshot();
  const snaps = Object.entries(l.snaps).slice(-30), first = snaps[0]?.[1], gain = snaps.length > 1 ? a.score - first : null, practice = [...SG_PRACTICE.code.slice(0, a.rows.some(r => SG_TECH.has(r.skill)) ? 4 : 0), ...(l.target === "data" || l.target === "ai" ? SG_PRACTICE.data : []), ...(l.target === "web" ? SG_PRACTICE.web : []), ...(l.target === "sec" ? SG_PRACTICE.sec : [])];
  const plan = a.gaps.slice(0, 6);
  return head("Skill Gap", "What's between you and your target?", "")
  + `<div class="callout">Rate yourself honestly — this is for you, not for anyone to see. The required skills are TEXO's simplified list for freshers in each domain; <b>always compare with the real internship or job posting</b>. ${INT().skills.length ? "Skills found in your resume start at “Basics”." : `<a href="#/intern">Add your resume</a> to pre-fill your skills.`}</div>
  <div class="grid split"><section class="card center">${lring(a.score, "Skill match")}<h3>${esc(a.label)}</h3><p class="muted small">How much of the core skill set you can already build with (level ${SG_NEED}+ counts as covered).</p>
      <label class="field">Target domain<select data-change="sgTarget">${Object.entries(INT_DOMAINS).map(([k, d]) => `<option value="${k}" ${l.target === k ? "selected" : ""}>${esc(d[0])}</option>`).join("")}</select></label>
      ${gain !== null ? `<p class="small ${gain >= 0 ? "ok" : ""}">${gain >= 0 ? "+" : ""}${gain} since ${esc(snaps[0][0])}</p>` : ""}${lineChart(snaps, "Skill match over time")}
      <button class="btn ghost sm" data-act="sgAsk">✨ Make me a 4-week plan</button></section>
    <section class="card"><h3>Your skills for ${esc(a.label)}</h3>${a.rows.map(r => `<div class="lrow"><div class="lhead"><span><b>${esc(r.skill)}</b></span><span class="${r.gap ? "warn" : "ok"} small">${r.gap ? `${r.gap} level${r.gap > 1 ? "s" : ""} to go` : "covered ✓"}</span></div>
        <div class="seg" role="radiogroup" aria-label="${esc(r.skill)} level">${SG_LEVELS.map((n, i) => `<button type="button" role="radio" aria-checked="${r.level === i}" class="${r.level === i ? "active" : ""}" data-act="sgSet" data-s="${esc(r.skill)}" data-v="${i}">${n}</button>`).join("")}</div></div>`).join("")}
      <p class="small muted">Levels: Basics = you've watched/read and tried examples · Can build = you made something small alone · Confident = you could teach it.</p></section></div>
  ${plan.length ? `<section class="card"><h3>Your learning roadmap</h3><ol class="list">${plan.map((g, i) => `<li><div><b>${i + 1}. ${esc(g.skill)}</b> <span class="muted small">(${esc(SG_LEVELS[g.level])} → ${esc(SG_LEVELS[SG_NEED])})</span><div class="row gap wrap">${sgLinks(g.skill).map(([n, u]) => `<a class="btn ghost sm" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(n)} ↗</a>`).join("")}</div></div></li>`).join("")}</ol>
      <small class="muted">These open searches on real sites — pick a well-reviewed course and finish it rather than starting many. Spend about 3–5 hours a week per skill.</small></section>` : `<div class="card"><h3>🎉 You cover the core skills for ${esc(a.label)}</h3><p>Raise levels to “Confident”, build the projects below, then apply — see <a href="#/ready">Placement Readiness</a> and <a href="#/intern">Internships</a>.</p></div>`}
  <div class="grid g2"><section class="card"><h3>Project ideas</h3><ul class="list">${(SG_PROJECTS[l.target] || []).map(p => `<li><span class="small">${esc(p)}</span></li>`).join("")}</ul><small class="muted">Put each finished project on GitHub with a short README, then add it to your resume.</small></section>
    <section class="card"><h3>Practice sites</h3>${practice.length ? `<ul class="list">${practice.map(([n, u]) => `<li><a class="small" href="${u}" target="_blank" rel="noopener noreferrer">${esc(n)} ↗</a></li>`).join("")}</ul>` : "<p class='muted small'>For this domain, practice by building the projects.</p>"}<small class="muted">Free to start. Do a little every day instead of long gaps.</small></section></div>`;
};
Object.assign(ACT, {
  sgSet: el => { const l = SG(); l.lv[el.dataset.s] = num(el.dataset.v, 0, 3, 0); S.sg = l; sgSnapshot(); save(); render(); },
  sgAsk: () => { const a = sgAnalyse(); location.hash = "#/ask"; setTimeout(() => sendChat(`I'm a ${studentDesc()} aiming for ${a.label} internships/jobs. My self-rated levels (0 none … 3 confident): ${a.rows.map(r => r.skill + " " + r.level).join(", ")}. Make a realistic 4-week plan to close the gaps (${a.gaps.map(g => g.skill).join(", ") || "none"}) using free resources, with one small project per week and weekly check-points. Don't invent course names or links.`), 150); }
});
document.addEventListener("change", e => { if (e.target.dataset?.change === "sgTarget") { const l = SG(); l.target = e.target.value; S.sg = l; save(); render(); } });
