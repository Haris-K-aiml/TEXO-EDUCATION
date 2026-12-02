const test = require("node:test"), assert = require("node:assert/strict");
const { make } = require("./harness");
const profile = { name: "Asha", college: "X", semester: "4", goal: "web", hours: 3, level: "college" };
const mk = (saved = {}) => make("2026-11-30T10:00:00", { profile, ...saved }, { features: true, life: true, community: true, scholar: true });
const add = (run, o) => { run(`S.sch = SCH(); S.sch.items.unshift(${JSON.stringify({ id: "s1", name: "Test Scholarship", status: "Planning", remind: true, docs: [], rules: {}, ...o })}); SCH(); schRemind(SCH().items[0])`); };

test("scholarships: page renders empty, lists no invented scholarships, warns about fees", () => {
  const { run } = mk(); const h = run("PAGES.scholar()");
  assert.match(h, /does <b>not<\/b> list scholarships itself/); assert.match(h, /never ask you to pay a fee/);
  assert.ok(run("SCH_PORTALS.every(p => p[1].startsWith('https://'))"));
});
test("scholarships: eligibility check compares your details with the rules you entered", () => {
  const { run } = mk(); add(run, { rules: { minMarks: 75, maxIncome: 300000, cats: "SC, ST, OBC", state: "", course: "" } });
  assert.match(run("schCheck(SCH().items[0]).t"), /Fill in/);                                 // nothing entered yet
  run("SCH().me.marks = 60; SCH().me.income = 200000; SCH().me.cat = 'OBC'"); assert.match(run("schCheck(SCH().items[0]).t"), /NOT eligible.*75%/);
  run("SCH().me.marks = 80"); assert.match(run("schCheck(SCH().items[0]).t"), /Matches/);
  run("SCH().me.income = 900000"); assert.match(run("schCheck(SCH().items[0]).t"), /income limit/);
  run("SCH().me.income = 100000; SCH().me.cat = 'General'"); assert.match(run("schCheck(SCH().items[0]).t"), /open to: SC, ST, OBC/);
});
test("scholarships: reminders 3 and 1 day before, removed when applied or deleted", () => {
  const { run } = mk(); add(run, { deadline: "2026-12-10" });
  assert.equal(run("S.reminders.filter(r => r.src === 'sch:s1').length"), 2); assert.equal(run("S.reminders[0].at.slice(0, 10)"), "2026-12-07");
  run("SCH().items[0].status = 'Applied'; schRemind(SCH().items[0])"); assert.equal(run("S.reminders.filter(r => r.src === 'sch:s1').length"), 0);
  add(run, { deadline: "2026-12-02", status: "Preparing documents" }); assert.equal(run("schUpcoming().length"), 1); assert.match(run("PAGES.dashboard()"), /Scholarship deadline/);
});
test("scholarships: tampered saved data is cleaned and escaped", () => {
  const { run } = mk({ sch: { items: [{ id: "<x>", name: "<img src=x onerror=alert(1)>", link: "javascript:alert(1)", deadline: "soon", status: "Hacked", rules: { minMarks: 999 }, docs: [{ t: "<b>d</b>", done: 1 }] }] } });
  assert.equal(run("SCH().items[0].link"), ""); assert.equal(run("SCH().items[0].status"), "Planning"); assert.equal(run("SCH().items[0].rules.minMarks"), 100); assert.equal(run("SCH().items[0].deadline"), "");
  run("UI.schView = SCH().items[0].id"); const h = run("PAGES.scholar()"); assert.ok(!/<img src=x|<b>d<\/b>/.test(h));
});
