const test = require("node:test"), assert = require("node:assert/strict");
const { make } = require("./harness");
const profile = { name: "Asha", college: "X", semester: "4", goal: "web", hours: 3, level: "college" };
const mk = (saved = {}) => make("2026-11-30T10:00:00", { profile, ...saved }, { features: true, life: true, community: true, scholar: true, intern: true, skills: true });

test("skill gap: score and gaps follow your levels; level 2 counts as covered", () => {
  const { run } = mk(); run("S.sg = { target: 'web', lv: {}, seeded: true }");
  assert.equal(run("sgAnalyse().score"), 0); assert.equal(run("sgAnalyse().gaps.length"), run("INT_DOMAINS.web[1].length"));
  run("for (const s of INT_DOMAINS.web[1]) SG().lv[s] = 2"); assert.equal(run("sgAnalyse().score"), 100); assert.equal(run("sgAnalyse().gaps.length"), 0);
  run("SG().lv.html = 3"); assert.equal(run("sgAnalyse().score"), 100);                         // above the need does not inflate the score
  run("SG().lv.react = 0"); assert.ok(run("sgAnalyse().score") < 100); assert.equal(run("sgAnalyse().gaps[0].skill"), "react");
});
test("skill gap: resume skills seed 'Basics' once; later edits are kept", () => {
  const { run } = mk({ intern: { skills: ["python", "sql"] } }); assert.equal(run("SG().lv.python"), 1); assert.equal(run("SG().lv.sql"), 1);
  run("SG().lv.python = 3; S.intern.skills = ['python', 'sql', 'git']; SG()"); assert.equal(run("SG().lv.python"), 3); assert.equal(run("'git' in SG().lv"), false);
});
test("skill gap: progress snapshots, roadmap links come from real sites, page renders for every domain", () => {
  const { run } = mk(); run("S.sg = { target: 'data', lv: {}, seeded: true }"); run("PAGES.skills()"); assert.ok(run("Object.keys(SG().snaps).length") >= 1);
  const links = JSON.parse(run("JSON.stringify(sgLinks('sql'))")); assert.ok(links.every(l => /^https:\/\/(www\.google\.com|www\.youtube\.com)\//.test(l[1])));
  for (const k of Object.keys(JSON.parse(run("JSON.stringify(INT_DOMAINS)")))) { run(`SG().target = '${k}'; S.sg = SG()`); assert.match(run("PAGES.skills()"), /Project ideas/); }
});
test("skill gap: tampered data is cleaned", () => {
  const { run } = mk({ sg: { target: "<x>", lv: { python: 99, "<b>": 2, sql: "abc" }, snaps: { "2026-01-01": 500, bad: 5 } } });
  assert.equal(run("SG().target"), "web"); assert.equal(run("SG().lv.python"), 3); assert.equal(run("'<b>' in SG().lv"), false); assert.equal(run("SG().lv.sql"), 0); assert.equal(run("SG().snaps['2026-01-01']"), 100); assert.equal(run("'bad' in SG().snaps"), false);
});
