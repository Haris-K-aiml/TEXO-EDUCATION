/* Tests for the Notes Hub extras (review, quiz, edit, import, export) and the previous-year paper finder. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { make, fakeAI } = require("./harness");

const profile = { name: "Test Student", college: "Anna University", semester: "4", goal: "web", hours: 3 };
const NOTE = { id: "n9", title: "OS basics", subject: "Operating Systems", semester: "4", own: true, saved: true, rating: 3, author: "You", tags: ["unit 1"],
  body: "Process: a program in execution\nThread: a lightweight unit of execution\nDeadlock: processes waiting on each other forever\nPaging: fixed-size memory blocks\nSemaphore: a signalling counter for synchronisation" };
const st = () => make("2026-11-30T10:00:00", { profile, notes: [NOTE] }, { features: true });

test("spaced repetition: remembered cards move up a box, forgotten ones come back tomorrow", () => {
  const { run } = st();
  assert.equal(run(`isDue({ q: "a", a: "b" })`), true);                                  // brand-new cards are due
  assert.deepEqual(JSON.parse(run(`(() => { const c = { q: "a", a: "b" }; gradeCard(c, true); return JSON.stringify(c); })()`)), { q: "a", a: "b", box: 2, due: "2026-12-02" });
  assert.deepEqual(JSON.parse(run(`(() => { const c = { q: "a", a: "b", box: 4 }; gradeCard(c, true); return JSON.stringify(c); })()`)), { q: "a", a: "b", box: 5, due: "2026-12-16" });
  assert.equal(run(`(() => { const c = { q: "a", a: "b", box: 5 }; gradeCard(c, true); return c.box; })()`), 5);   // top box stays
  assert.deepEqual(JSON.parse(run(`(() => { const c = { q: "a", a: "b", box: 4 }; gradeCard(c, false); return JSON.stringify(c); })()`)), { q: "a", a: "b", box: 1, due: "2026-12-01" });
});

test("daily review: only due cards are listed; a forgotten card is shown again once; results are saved", () => {
  const { run } = st();
  run(`S.decks.n9 = [{ q: "q1", a: "a1" }, { q: "q2", a: "a2", box: 3, due: "2026-12-05" }, { q: "q3", a: "a3", box: 1, due: "2026-11-29" }]`);
  assert.deepEqual(JSON.parse(run("JSON.stringify(deckStats())")), { cards: 3, due: 2 });
  run("startReview()");
  assert.equal(run("RV.list.length"), 2);
  run(`ACT.revFlip(); ACT.revGrade({ dataset: { k: "0" } })`);                              // forget the first card
  assert.equal(run("RV.list.length"), 3);                                                   // it is queued once more
  run(`ACT.revFlip(); ACT.revGrade({ dataset: { k: "1" } }); ACT.revFlip(); ACT.revGrade({ dataset: { k: "1" } })`);
  assert.equal(run("RV.i >= RV.list.length"), true);
  assert.equal(run("RV.good"), 2); assert.equal(run("RV.bad"), 1);
  assert.equal(run("dueList().length"), 0);                                                 // everything is scheduled for later
  assert.ok(run("S.decks.n9.every(c => c.due > '2026-11-30')"));
});

test("studying a whole deck also schedules its cards", () => {
  const { run } = st();
  run(`S.decks.n9 = [{ q: "q1", a: "a1" }, { q: "q2", a: "a2" }]; Object.assign(D, { id: "n9", i: 0, flip: false, known: 0 }); ACT.deckNext({ dataset: { k: "1" } }); ACT.deckNext({ dataset: { k: "0" } });`);
  assert.equal(run("S.decks.n9[0].box"), 2); assert.equal(run("S.decks.n9[1].box"), 1);
  assert.equal(run("S.decks.n9[1].due"), "2026-12-01");
});

test("quiz on a note (on-device): questions come from Term: meaning lines", () => {
  const { run } = st();
  const qs = JSON.parse(run("JSON.stringify(offlineNoteQuiz(S.notes[0]))"));
  assert.ok(qs.length >= 4);
  for (const q of qs) { assert.equal(q.o.length, 4); assert.equal(new Set(q.o).size, 4); assert.ok(q.e.includes(q.o[q.a].replace(/…$/, "").slice(0, 20))); }
  assert.deepEqual(JSON.parse(run(`JSON.stringify(offlineNoteQuiz({ body: "Only one: line here\\nSome sentence without a term." }))`)), []);
});

test("quiz on a note (AI): validated questions open a note quiz that does not touch interview scores", async () => {
  const good = [{ q: "What is a deadlock?", o: ["Processes waiting forever", "A fast program", "A full disk", "A virus"], a: 0, e: "Circular waiting." }, { q: "bad", o: ["a", "a", "b", "c"], a: 1 }];
  const t = make("2026-11-30T10:00:00", { profile, notes: [NOTE] }, { features: true, fetch: fakeAI({ groq: "Here:\n" + JSON.stringify(good) }) });
  t.run(`Object.assign(S.settings.providers, { groq: { key: "K", model: "llama-3.3-70b-versatile" } }); render = () => {};`);
  await t.run(`startNoteQuiz("n9", document.createElement("button"))`);
  assert.equal(t.run("UI.quiz.fromNote"), "n9"); assert.equal(t.run("UI.quiz.qs.length"), 1);
  assert.equal(t.run("UI.quiz.qs[0].o[UI.quiz.qs[0].a]"), "Processes waiting forever");
  assert.ok(t.run("PAGES.notes()").includes("Question 1 of 1"));
  assert.ok(!t.run("PAGES.prep()").includes("Question 1 of 1"));
  const before = t.run("S.interviews.length");
  t.run(`ACT.quizAnswer({ dataset: { k: String(UI.quiz.qs[0].a) } }); ACT.quizNext();`);
  assert.equal(t.run("UI.quiz.done"), true); assert.equal(t.run("S.interviews.length"), before);
  assert.ok(t.run("PAGES.notes()").includes("Back to my notes"));
  t.run("ACT.quizAgain()"); assert.equal(t.run("UI.quiz.done"), false); assert.equal(t.run("UI.quiz.qs.length"), 1);
});

test("notes list: search finds tags, tag filter and sorting work", () => {
  const { run } = st();
  run(`S.notes.push({ id: "n8", title: "Zebra DBMS", subject: "DBMS", semester: "3", body: "Normal forms", tags: ["exam", "unit 2"], rating: 5, author: "x", own: true });`);
  const titles = () => [...run("notesList()").matchAll(/<h3>([^<]+)<\/h3>/g)].map(m => m[1]);
  assert.deepEqual(titles().sort(), ["OS basics", "Zebra DBMS"].concat(run("S.notes.slice(2).map(n => n.title)")).sort());
  run(`UI.q = "unit 2"`); assert.deepEqual(titles(), ["Zebra DBMS"]);
  run(`UI.q = ""; UI.tag = "unit 1"`); assert.deepEqual(titles(), ["OS basics"]);
  run(`UI.tag = ""; UI.sort = "top"`); assert.equal(titles()[0], "Zebra DBMS");
  run(`UI.sort = "az"`); assert.equal(titles()[0], run("[...S.notes].map(n => n.title).sort((a, b) => a.localeCompare(b))[0]"));
});

test("editing: changes are saved, tags parsed, old flashcards dropped; starter notes are copied first", () => {
  const { run } = st();
  run(`S.decks.n9 = [{ q: "q", a: "a" }]`);
  assert.equal(run(`applyNoteEdit("n9", { title: "OS notes v2", subject: "OS", semester: "9", tags: "Exam, #Unit 3 ,exam", body: "new body" })`), true);
  assert.equal(run("S.notes[0].title"), "OS notes v2"); assert.equal(run("S.notes[0].semester"), "8");
  assert.deepEqual(JSON.parse(run("JSON.stringify(S.notes[0].tags)")), ["exam", "unit 3"]);
  assert.equal(run('"n9" in S.decks'), false);
  const before = run("S.notes.length");
  run(`S.notes.push({ id: "st1", title: "Starter", subject: "X", semester: "1", body: "b", own: false, author: "TEXO starter", tags: [] }); openEditNote("st1");`);
  assert.equal(run("S.notes.length"), before + 2);                                           // the starter + a personal copy
  assert.ok(run(`S.notes.some(n => n.own && n.title === "Starter (my copy)")`));
});

test("import a text file creates a note; unsupported files and oversize files are refused", async () => {
  const { run, log } = st();
  run("render = () => {}; openEditNote = () => {};");
  await run(`importNoteFile({ name: "os_unit-1 notes.txt", type: "text/plain", size: 200, text: async () => "Process: a program in execution\\nThread: a unit of execution" })`);
  assert.equal(run("S.notes[0].title"), "os unit 1 notes"); assert.deepEqual(JSON.parse(run("JSON.stringify(S.notes[0].tags)")), ["imported"]);
  assert.equal(run("S.notes[0].own"), true);
  const n = run("S.notes.length");
  await run(`importNoteFile({ name: "virus.exe", type: "application/octet-stream", size: 10 })`);
  await run(`importNoteFile({ name: "huge.pdf", type: "application/pdf", size: 99999999 })`);
  assert.equal(run("S.notes.length"), n);
  assert.ok(log.toasts.some(t => /Choose a PDF/.test(t)) && log.toasts.some(t => /too large/.test(t)));
  await assert.rejects(Promise.resolve(run(`transcribeWithGemini({ image: { mime: "image/jpeg", data: "QQ==" } }, NOTE_PROMPT)`)), /Gemini key/);
});

test("export builds a readable markdown file", () => {
  const { run } = st();
  const md = run("notesToMarkdown(S.notes)");
  assert.match(md, /# My TEXO notes/); assert.match(md, /## OS basics/); assert.match(md, /#unit-1/); assert.match(md, /Deadlock: processes waiting/);
});

test("saved notes and flashcards keep tags and review dates but lose bad values", () => {
  const saved = { profile, notes: [{ id: "a1", title: "t", subject: "s", semester: "2", body: "b", tags: ["ok", 5, "x".repeat(60), "<b>"], own: "yes", saved: 1, updated: "now" }],
    decks: { a1: [{ q: "q", a: "a", box: 99, due: "tomorrow" }, { q: "q2", a: "a2", box: 2, due: "2026-12-03" }] } };
  const { run } = make("2026-11-30T10:00:00", saved, { features: true });
  const S = JSON.parse(run("JSON.stringify(S)"));
  assert.equal(S.notes[0].tags.length, 4); assert.equal(S.notes[0].tags[2].length, 24); assert.equal(S.notes[0].own, true); assert.equal(S.notes[0].updated, 0);
  assert.equal(S.decks.a1[0].box, 5); assert.equal(S.decks.a1[0].due, ""); assert.equal(S.decks.a1[1].due, "2026-12-03");
  assert.ok(!run("notesList()").includes("<b>"));
});

/* ---------------- previous-year paper finder ---------------- */
const PAPERS = [
  { id: "p1", title: "OS End Sem 2024", subject: "Operating Systems", college: "Anna University", year: "2024", exam: "End semester", semester: "4" },
  { id: "p2", title: "OS End Sem 2023", subject: "operating systems", college: "VIT", year: "2023", exam: "End semester", semester: "4" },
  { id: "p3", title: "OS CAT", subject: "Operating Systems (CS3451)", college: "Anna University", year: "2024", exam: "Internal / CAT", semester: "4" },
  { id: "p4", title: "DBMS End Sem", subject: "DBMS", college: "Anna University", year: "2024", exam: "End semester", semester: "4" }
];
test("finder: library results are ranked by subject, college, year and exam type", () => {
  const { run } = make("2026-11-30T10:00:00", { profile, papers: PAPERS.map(p => ({ ...p, size: 1, date: "2026-11-01" })) }, { features: true });
  const ids = f => JSON.parse(run(`JSON.stringify(searchLibrary(${JSON.stringify(f)}).map(p => p.id))`));
  assert.deepEqual(ids({ subject: "Operating Systems", college: "Anna University", year: "2024", exam: "End semester", sem: "4" }), ["p1", "p3", "p2"]);
  assert.deepEqual(ids({ subject: "operating systems" }).sort(), ["p1", "p2", "p3"]);
  assert.deepEqual(ids({ subject: "Networks" }), []);                                          // wrong subject is never returned
  assert.deepEqual(ids({ college: "VIT" }), ["p2"]);                                           // college alone works too
});

test("finder: the form runs the search, web links are encoded, and the page shows both", async () => {
  const t = make("2026-11-30T10:00:00", { profile, papers: PAPERS.map(p => ({ ...p, size: 1, date: "2026-11-01" })) }, { features: true });
  t.run(`globalThis.FormData = class { constructor(f) { this.f = f; } get(k) { return this.f[k] ?? null; } }; render = () => {}; UI.server = false;`);
  await t.run(`SUBMIT.findPapers({ college: "Anna University", subject: "Operating Systems", exam: "Any", year: "2024", sem: "4" })`);
  assert.equal(t.run("UI.find.results.length"), 3); assert.equal(t.run("UI.find.results[0].id"), "p1");
  const links = JSON.parse(t.run("JSON.stringify(webSearchLinks(UI.find))"));
  assert.equal(links.length, 3);
  assert.match(links[0][1], /^https:\/\/www\.google\.com\/search\?q=/); assert.match(links[0][1], /filetype%3Apdf/);
  assert.ok(decodeURIComponent(links[0][1]).includes('"Anna University" "Operating Systems" previous year question paper 2024 semester 4'));
  const html = t.run("papersPage()");
  assert.ok(html.includes("In TEXO's library") && html.includes("Search the web") && html.includes("OS End Sem 2024") && html.includes('rel="noopener noreferrer"'));
  await t.run(`SUBMIT.findPapers({ subject: "  " })`);                                     // empty subject is refused
  assert.ok(t.log.toasts.at(-1).includes("subject"));
});

test("finder: 'Ask AI' uses Google Search through Gemini only and refuses without a Gemini key", async () => {
  const calls = [];
  const t = make("2026-11-30T10:00:00", { profile }, { features: true, fetch: fakeAI({ gemini: "- [OS paper 2024](https://example.edu/os-2024.pdf) — End semester" }, calls) });
  t.run(`render = () => {}; UI.find = { college: "Anna University", subject: "Operating Systems", exam: "Any", year: "", sem: "", done: true, results: [] };`);
  await t.run("findPapersWithAI()"); assert.ok(t.log.toasts.at(-1).includes("Gemini key")); assert.equal(calls.length, 0);
  t.run(`Object.assign(S.settings.providers, { gemini: { key: "K", model: "gemini-flash-latest" } })`);
  await t.run("findPapersWithAI()");
  const sent = JSON.stringify(calls.at(-1).body);
  assert.ok(sent.includes("google_search")); assert.ok(sent.includes("never invent a link")); assert.ok(sent.includes("Anna University"));
  assert.match(t.run("UI.find.ai"), /example\.edu/);
  assert.ok(t.run("md(UI.find.ai)").includes("(example.edu)"));
});
