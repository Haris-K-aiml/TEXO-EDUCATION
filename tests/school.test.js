const test = require("node:test"), assert = require("node:assert/strict");
const { make } = require("./harness");
const school = { name: "Asha", level: "school", college: "GHSS Salem", semester: "10", board: "CBSE", stream: "Not applicable", goal: "explore", hours: 2 };
const college = { name: "Ravi", level: "college", college: "Anna University", semester: "4", goal: "web", hours: 3 };
const sch = () => make("2026-11-30T10:00:00", { profile: school }, { features: true });

test("school: profile values are kept and clamped per level", () => {
  const { run } = make("2026-11-30T10:00:00", { profile: { ...school, semester: "99", goal: "swe" } }, { features: true });
  assert.equal(run("S.profile.semester"), "12");
  assert.equal(run("S.profile.goal"), "explore");               // a college goal is not valid for a school student
  const c = make("2026-11-30T10:00:00", { profile: { ...college, semester: "11" } }, { features: true });
  assert.equal(c.run("S.profile.semester"), "8");
});
test("school: careers, roles, labels and exam types follow the level", () => {
  const { run } = sch();
  assert.equal(run("careersFor('school').length"), 9);
  assert.ok(run("careersFor('school').every(k => ROADMAPS[k].steps.length >= 4)"));
  assert.equal(run("termWord()"), "Class"); assert.equal(run("navLabel('prep','x')"), "Practice Quiz");
  assert.ok(run("examTypes().includes('Board exam (Class 10 / 12)')"));
  assert.ok(run("quizRoles().every(r => MCQ_BANK[r].school)"));
  const c = make("2026-11-30T10:00:00", { profile: college }, { features: true });
  assert.equal(c.run("termWord()"), "Semester"); assert.ok(c.run("quizRoles().every(r => !MCQ_BANK[r].school)"));
});
test("school quiz: every school subject has valid questions, own class band comes first", () => {
  const { run } = sch();
  assert.equal(run("SCHOOL_ORDER.length"), 8);
  const bad = run("SCHOOL_ORDER.flatMap(r => MCQ_BANK[r].qs.flatMap((t,i) => new Set(t.slice(1,5)).size === 4 && t[0] && t[5] ? [] : [r+i]))");
  assert.deepEqual([...bad], []);
  run("startQuiz('s_maths', 5)");
  const band = run("classBand()"); assert.equal(band, "9-10");
  const firstBands = run("UI.quiz.qs.map(q => q.band)");
  const inBand = run("MCQ_BANK.s_maths.qs.filter(t => t[6] === '9-10').length");
  assert.ok([...firstBands].slice(0, Math.min(5, inBand)).every(b => b === "9-10"));
});
test("school: starter notes swap and the AI is told the class", () => {
  const { run } = make("2026-11-30T10:00:00", { profile: school }, { features: true });
  run("applyLevelDefaults()");
  assert.ok(run("S.notes.length > 0 && S.notes.every(n => !n.own)"));
  assert.match(run("studentDesc()"), /Class 10 school student \(CBSE\)/);
  assert.match(run("studentContext()"), /Class 10/);
});
test("colleges: list is large, unique, and sameCollege matches sensibly", () => {
  const { run } = sch();
  assert.ok(run("COLLEGES.length") >= 300);
  assert.equal(run("new Set(COLLEGES.map(c => c.toLowerCase())).size"), run("COLLEGES.length"));
  assert.ok(run("sameCollege('Anna University', 'anna university, chennai')"));
  assert.ok(!run("sameCollege('Anna University', 'Delhi University')"));
  assert.ok(!run("sameCollege('', 'Anna University')"));
});
