const test = require("node:test"), assert = require("node:assert/strict");
const { make } = require("./harness");
const profile = { name: "Asha", college: "X", semester: "4", goal: "web", hours: 3, level: "college" };
const mk = (saved = {}) => make("2026-11-30T10:00:00", { profile, ...saved }, { features: true, life: true, community: true, scholar: true, intern: true });
const RESUME = "Asha K. asha@mail.com B.Tech CSE. Skills: Python, SQL, HTML, CSS, JavaScript, React, Git and GitHub. Projects: built a Flask app (Python) with SQLite; solved 150 problems on LeetCode. Led the coding club team.";

test("internships: skills are read from the resume text", () => {
  const { run } = mk(); const found = [...JSON.parse(run(`JSON.stringify(intakeResume(${JSON.stringify(RESUME)}))`))];
  for (const s of ["python", "sql", "html", "css", "javascript", "react", "git", "django", "problem solving", "teamwork"]) assert.ok(found.includes(s), s);
  assert.ok(!found.includes("aws") && !found.includes("android"));
  assert.deepEqual([...JSON.parse(run("JSON.stringify(INT().skills)"))], found);
});
test("internships: domains are ranked by fit, links come from real portals only", () => {
  const { run } = mk(); run(`intakeResume(${JSON.stringify(RESUME)})`);
  const doms = JSON.parse(run("JSON.stringify(intDomains())")); assert.ok(["web", "python"].includes(doms[0].k)); assert.ok(doms[0].pct >= 70);
  const links = JSON.parse(run("JSON.stringify(intLinks(intDomains()[0], 'Remote'))"));
  assert.ok(links.every(l => /^https:\/\/(www\.google\.com|www\.linkedin\.com|in\.indeed\.com|internship\.aicte-india\.org)/.test(l[1]))); assert.ok(links.some(l => /f_WT=2/.test(l[1])));
  assert.match(run("PAGES.intern()"), /does <b>not<\/b> list internships/);
});
test("internships: required skills are compared with the resume", () => {
  const { run } = mk(); run(`intakeResume(${JSON.stringify(RESUME)})`);
  const f = JSON.parse(run("JSON.stringify(intFit(['python', 'SQL', 'docker', 'aws']))")); assert.equal(f.pct, 50); assert.deepEqual(f.missing, ["docker", "aws"]);
  assert.equal(run("intFit([])"), null);
});
test("internships: tracker saves, scam-checks offers, sets follow-up reminders, feeds badges", () => {
  const { run } = mk();
  run("INT().items.unshift({ id: 'i1', company: 'Acme', role: 'Web Intern', status: 'Applied', follow: '2026-12-05', req: ['html'], scam: 'high' }); intRemind(INT().items[0])");
  assert.equal(run("S.reminders.filter(r => r.src === 'int:i1').length"), 1);
  assert.match(run("PAGES.intern()"), /HIGH risk/);
  run("checkBadges()"); assert.ok(run("'appliedfirst' in L().badges"));
  run("INT().items[0].status = 'Rejected'; intRemind(INT().items[0])"); assert.equal(run("S.reminders.filter(r => r.src === 'int:i1').length"), 0);
});
test("internships: tampered saved data is cleaned and escaped", () => {
  const { run } = mk({ intern: { skills: ["python", "<x>", "hack"], items: [{ id: "<q>", company: "<img src=x onerror=alert(1)>", role: "r", link: "javascript:1", status: "Hired!", req: ["<b>z</b>"], follow: "tomorrow" }] } });
  assert.deepEqual([...JSON.parse(run("JSON.stringify(INT().skills)"))], ["python"]); assert.equal(run("INT().items[0].link"), ""); assert.equal(run("INT().items[0].status"), "Saved"); assert.equal(run("INT().items[0].follow"), "");
  run("UI.intOpen = INT().items[0].id"); assert.ok(!/<img src=x|<b>z<\/b>/.test(run("PAGES.intern()")));
});
