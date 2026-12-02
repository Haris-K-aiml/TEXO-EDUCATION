const test = require("node:test"), assert = require("node:assert/strict");
const { make } = require("./harness");
const profile = { name: "Asha", college: "X", semester: "4", goal: "web", hours: 3, level: "college" };
const units = [
  { name: "Unit I", topics: ["Process concept", "Threads"], hours: 8 }, { name: "Unit II", topics: ["Deadlock", "Banker's algorithm"], hours: 8 },
  { name: "Unit III", topics: ["Paging", "Segmentation"], hours: 8 }, { name: "Unit IV", topics: ["File systems", "Disk scheduling"], hours: 8 }];
const sub = { id: "s1", subject: "Operating Systems", file: "os.pdf", semester: "4", pages: 2, text: "Unit I Process concept Threads ".repeat(30), units, notes: "", cheat: "", paperInfo: null };
const ALL = { features: true, life: true, community: true, scholar: true, intern: true, skills: true, comm: true, hub: true, account: true, admin: true };
test("syllabus quiz: questions come only from the student's units; right answer is always among the options", () => {
  const { run } = make("2026-11-30T10:00:00", { profile, syllabi: [sub] }, ALL);
  const qs = JSON.parse(run("JSON.stringify(syllabusQuiz(S.syllabi[0]))"));
  assert.ok(qs.length >= 8, "enough questions for a 4-unit syllabus");
  const known = new Set(units.flatMap(u => [u.name, ...u.topics]));
  for (const q of qs) {
    assert.equal(q.o.length, 4); assert.equal(new Set(q.o).size, 4);
    assert.ok(q.o[q.a] !== undefined); assert.ok(q.o.every(o => known.has(o)), "options come from this syllabus");
    assert.match(q.e, /./);
  }
});
test("syllabus quiz: no detected units gives no questions and no crash; Quiz me button is on the card", () => {
  const empty = { ...sub, id: "s2", units: [], text: "short" };
  const { run } = make("2026-11-30T10:00:00", { profile, syllabi: [empty, sub] }, ALL);
  assert.equal(run("syllabusQuiz(S.syllabi[0]).length"), 0);
  run("UI.libTab = 'syllabus'"); assert.match(run("PAGES.notes()"), /sylQuiz/);
});
