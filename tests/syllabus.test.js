/* Tests for the Roadmap careers and the syllabus check / ranking / notes / cheat sheet. Run:  node --test tests/ */
const test = require("node:test");
const assert = require("node:assert/strict");
const { make } = require("./harness");

const profile = { name: "Test Student", college: "Demo College", semester: "4", goal: "web", hours: 3 };
const SYLLABUS = `OPERATING SYSTEMS   Course Code: CS3451   L T P C 3 0 0 3
COURSE OBJECTIVES: To understand the basics of operating systems and their design.
UNIT I INTRODUCTION 9
Computer system organization, operating system structure, system calls, virtual machines
UNIT II PROCESS MANAGEMENT 10
Processes, threads, CPU scheduling, process synchronization, deadlocks, semaphores
Module 3: Memory Management (8 hours)
Paging, segmentation, virtual memory, demand paging, page replacement
UNIT IV - FILE SYSTEMS 9
File concept, directory structure, allocation methods, disk scheduling
TOTAL: 36 PERIODS
TEXT BOOKS:
1. Silberschatz, Galvin, Gagne, Operating System Concepts, Wiley.
2. Tanenbaum, Modern Operating Systems, Pearson.
REFERENCES: 1. Stallings, Operating Systems.
Lecture hours and credits as per university regulations for the semester.`;
const mk = (extra = "") => `(() => { const text = ${JSON.stringify(SYLLABUS)}; return { id: "s1", file: "os.pdf", subject: "Operating Systems", semester: "4", pages: 2, text, units: parseUnits(text), notes: "", cheat: "", paperInfo: null${extra} }; })()`;

test("Roadmap: 16 college + 9 school careers, each with real steps, hours and https links", () => {
  const { run } = make();
  assert.equal(run("careersFor(\"college\").length"), 16); assert.equal(run("careersFor(\"school\").length"), 9);
  const bad = JSON.parse(run(`JSON.stringify(Object.entries(ROADMAPS).flatMap(([k, r]) => (!r.title || !r.emoji || r.steps.length < 5 ? [k] : []).concat(r.steps.flatMap((s, i) => (!s.t || !s.d || !(s.hrs > 0) || !/^https:\\/\\//.test(s.link)) ? [k + "#" + i] : []))))`));
  assert.deepEqual(bad, []);
  for (const key of ["swe", "python", "java", "cloud", "qa", "embedded", "dataeng", "gamedev", "ba", "marketing"]) assert.ok(run(`!!ROADMAPS.${key}`), key);
});

test("syllabus parsing: units, hours and topics are found; book lists are not topics", () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { features: true });
  const units = JSON.parse(run(`JSON.stringify(parseUnits(${JSON.stringify(SYLLABUS)}))`));
  assert.equal(units.length, 4);
  assert.deepEqual(units.map(u => u.hours), [9, 10, 8, 9]);
  assert.equal(units[0].name, "Unit I"); assert.equal(units[0].title, "INTRODUCTION");
  assert.equal(units[2].name, "Module 3"); assert.equal(units[2].title, "Memory Management");
  assert.equal(units[3].title, "FILE SYSTEMS");
  assert.ok(units[1].topics.includes("deadlocks"));
  const lastTopics = units[3].topics.join(" | ");
  assert.ok(!/Silberschatz|Tanenbaum|Stallings|PERIODS/i.test(lastTopics), lastTopics);
});

test("syllabus check: good file passes, scans and wrong files are flagged", () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { features: true });
  const good = JSON.parse(run(`JSON.stringify(syllabusCheck(${mk()}))`));
  assert.equal(good.isSyllabus, true); assert.equal(good.passed, good.checks.length); assert.equal(good.hrs, 36);
  const scan = JSON.parse(run(`JSON.stringify(syllabusCheck({ text: "OS", units: [] }))`));
  assert.equal(scan.isSyllabus, false);
  assert.match(scan.checks[0].text, /scan or photo/);
  const wrong = JSON.parse(run(`JSON.stringify(syllabusCheck({ text: "Dear sir, please find the attached invoice for the items purchased last month. ".repeat(10), units: [] }))`));
  assert.equal(wrong.isSyllabus, false);
});

test("important topics: heavier units rank higher, levels are assigned, past papers boost topics", () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { features: true });
  const r = JSON.parse(run(`JSON.stringify(rankTopics(${mk()}))`));
  assert.equal(r.length, JSON.parse(run(`JSON.stringify(${mk()}.units.reduce((a, u) => a + u.topics.length, 0))`)));
  assert.ok(r[0].score >= r.at(-1).score);
  assert.equal(r[0].level, "High"); assert.equal(r.at(-1).level, "Low");
  const heavy = r.find(x => x.unit === "Unit II").share, light = r.find(x => x.unit === "Module 3").share;
  assert.ok(heavy > light);
  // a topic asked in every past paper jumps to the top
  const boosted = JSON.parse(run(`JSON.stringify(rankTopics(${mk(', paperInfo: { papers: 4, counts: { "virtual memory": 4 }, names: [] }')}).slice(0, 2).map(x => x.topic))`));
  assert.ok(boosted.includes("virtual memory"));
});

test("past papers: subject matching and re-ranking from paper text", async () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { features: true });
  assert.ok(run(`sameSubject("Operating Systems", "operating system (CS3451)")`));
  assert.ok(run(`sameSubject("DBMS", "dbms")`));
  assert.ok(!run(`sameSubject("Operating Systems", "Computer Networks")`));
  run(`S.syllabi = [${mk()}]; S.papers = [{ id: "p1", subject: "Operating Systems", title: "End sem 2024" }, { id: "p2", subject: "operating systems", title: "End sem 2023" }, { id: "p3", subject: "Networks", title: "other" }];
       paperBlob = async () => ({ arrayBuffer: async () => new ArrayBuffer(8) });
       pdfText = async () => ({ text: "q1 explain paging and segmentation with neat diagrams. q2 discuss cpu scheduling algorithms and deadlocks in detail. " .repeat(3) + "x".repeat(200) });
       render = () => {};`);
  assert.equal(run("pastPapersFor(S.syllabi[0]).length"), 2);
  await run(`rankWithPastPapers("s1", document.createElement("button"))`);
  assert.equal(run("S.syllabi[0].paperInfo.papers"), 2);
  assert.equal(run(`S.syllabi[0].paperInfo.counts["Paging"]`) ?? run(`S.syllabi[0].paperInfo.counts["paging"]`), 2);
  assert.equal(run(`S.syllabi[0].paperInfo.counts["deadlocks"]`), 2);
  assert.equal(run(`S.syllabi[0].paperInfo.counts["semaphores"]`), 0);
});

test("offline notes and cheat sheet: top topics, every unit, no raw markdown quotes", () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { features: true });
  const notes = run(`offlineSyllabusNotes(${mk()})`), cheat = run(`offlineCheatSheet(${mk()})`);
  assert.match(notes, /Study these first/);
  for (const t of ["Unit I", "Unit II", "Module 3", "Unit IV"]) { assert.ok(notes.includes(t), "notes " + t); assert.ok(cheat.includes(t), "cheat " + t); }
  assert.match(notes, /Define \*\*/); assert.match(notes, /Differentiate between/);
  assert.match(cheat, /Exam-day checklist/);
  assert.ok(!cheat.split("\n").some(l => l.startsWith(">")));
  const html = run(`md(offlineCheatSheet(${mk()}))`);
  assert.ok(html.includes("<strong>") && !html.includes("&gt;"));
  assert.match(run(`offlineCheatSheet({ subject: "X", units: [], text: "" })`), /nothing to summarise/);
});

test("saved syllabi and papers from a tampered backup are cleaned on load", () => {
  const saved = { profile, syllabi: [{ id: '"><img src=x onerror=alert(1)>', file: "<b>x</b>.pdf", subject: "OS", semester: "99", pages: "<svg>", text: "t", notes: "n",
      units: [{ name: "<i>U</i>", title: "t", hours: "<b>5</b>", topics: ["ok", 7, { a: 1 }] }], paperInfo: { papers: "<x>", counts: { "a topic": "9999" }, names: ["n"] } }],
    papers: [{ id: "../../x", title: "t", subject: "s", size: "huge", date: "nope" }], myPapers: { "not-a-hex-key": "tok", ["a".repeat(32)]: "token", ["b".repeat(32)]: { evil: true } } };
  const { run } = make("2026-11-30T10:00:00", saved, { features: true });
  const S = JSON.parse(run("JSON.stringify(S)"));
  assert.match(S.syllabi[0].id, /^[a-z0-9_]+$/i);
  assert.equal(S.syllabi[0].semester, "8"); assert.equal(S.syllabi[0].pages, 0);
  assert.equal(S.syllabi[0].units[0].hours, 0); assert.equal(S.syllabi[0].units[0].topics.length, 3);
  assert.equal(S.syllabi[0].paperInfo.papers, 0); assert.equal(S.syllabi[0].paperInfo.counts["a topic"], 50);
  assert.match(S.papers[0].id, /^[a-z0-9_]+$/i); assert.equal(S.papers[0].size, 0); assert.equal(S.papers[0].date, "2026-11-30");
  assert.deepEqual(Object.keys(S.myPapers), ["a".repeat(32)]);
  // and the page renders it without letting the injected markup through
  const html = run("syllabusPage()");
  assert.ok(!html.includes("<img src=x"));
});

test("AI notes and cheat sheet: ranked topics are sent, the syllabus is fenced, results are saved", async () => {
  const { fakeAI } = require("./harness");
  const calls = [];
  const t = make("2026-11-30T10:00:00", { profile }, { features: true, fetch: fakeAI({ groq: "## AI NOTES\n- point" }, calls) });
  t.run(`Object.assign(S.settings.providers, { groq: { key: "K", model: "llama-3.3-70b-versatile" } }); S.syllabi = [${mk()}]; render = () => {};`);
  await t.run(`generateSylNotes("s1", document.createElement("button"))`);
  let sent = calls.filter(c => c.prov === "groq" && c.url.includes("chat")).at(-1).body.messages;
  assert.match(sent.at(-1).content, /Top 10 most important topics/);
  assert.match(sent.at(-1).content, /<document type="syllabus">/);
  assert.match(sent.at(-1).content, /Process Management|PROCESS MANAGEMENT/);
  assert.match(sent[0].content, /SAFETY/);
  assert.match(t.run("S.syllabi[0].notes"), /AI NOTES/);
  assert.ok(t.run(`S.notes.some(n => n.id === "syl_s1" && /AI NOTES/.test(n.body))`));
  await t.run(`generateSylCheat("s1", document.createElement("button"))`);
  sent = calls.filter(c => c.prov === "groq" && c.url.includes("chat")).at(-1).body.messages;
  assert.match(sent.at(-1).content, /ONE-PAGE CHEAT SHEET/);
  assert.match(t.run("S.syllabi[0].cheat"), /AI NOTES/);
  assert.ok(!sent[0].content.includes("Demo College"));        // college stays private unless the student allows it
});
