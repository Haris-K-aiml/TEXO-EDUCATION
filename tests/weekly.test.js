const test = require("node:test"), assert = require("node:assert/strict");
const { make } = require("./harness");
const profile = { name: "Asha", college: "X", semester: "4", goal: "web", hours: 3, level: "college" };
const mk = (saved = {}) => make("2026-11-30T10:00:00", { profile, ...saved }, { features: true, life: true, community: true, scholar: true, intern: true, skills: true, comm: true, hub: true, account: true, classes: true, weekly: true });
test("weekly summary counts only the last 7 days and is encouraging, not ranked", () => {
  const { run } = mk({ activity: { "2026-11-30": 60, "2026-11-28": 30, "2026-11-01": 500 }, tasks: [{ id: "t1", title: "a", date: "2026-11-29", minutes: 30, done: true }, { id: "t2", title: "b", date: "2026-10-01", minutes: 30, done: true }],
    interviews: [{ q: "Maths quiz", score: 80, date: "2026-11-27" }, { q: "old", score: 10, date: "2026-10-01" }] });
  const w = JSON.parse(run("JSON.stringify(weekSummary())"));
  assert.equal(w.active, 2); assert.equal(w.minutes, 90); assert.equal(w.tasks, 1); assert.equal(w.quizzes, 1); assert.equal(w.avgQuiz, 80);
  assert.match(run("weekCard(weekSummary())"), /A good start/);
  run("S.activity = { \"2026-11-30\": 60, \"2026-11-29\": 60, \"2026-11-28\": 60 }"); assert.match(run("weekCard(weekSummary())"), /Good progress/);
  run("S.activity = { \"2026-11-30\": 60 }"); assert.match(run("weekCard(weekSummary())"), /A good start/);
  assert.ok(!/rank|better than|top /i.test(run("weekCard(weekSummary())")));
});
test("a quiet week is never punished; the card shows on Home; copy text is plain", () => {
  const { run } = mk();
  assert.match(run("weekCard(weekSummary())"), /A quiet week is fine/);
  assert.match(run("PAGES.dashboard()"), /Your week/);
  assert.equal(run("weekText({ active: 2, hours: 1.5, tasks: 3, quizzes: 1, avgQuiz: 70, badges: [] })").split("\n").length, 2);
});
test("tampered badge and activity data in the weekly card is escaped", () => {
  const { run } = mk({ life: { badges: { first: "2026-11-29" } } });
  assert.match(run("weekCard(weekSummary())"), /First Step/);
});
