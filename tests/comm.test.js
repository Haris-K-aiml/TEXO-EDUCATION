const test = require("node:test"), assert = require("node:assert/strict");
const { make, fakeAI } = require("./harness");
const profile = { name: "Asha", college: "X", semester: "4", goal: "web", hours: 3, level: "college" };
const mk = (saved = {}, fetch) => make("2026-11-30T10:00:00", { profile, ...saved }, { features: true, life: true, community: true, scholar: true, intern: true, skills: true, comm: true, fetch });

test("speech stats: pace, fillers and variety are measured; short answers are flagged", () => {
  const { run } = mk(); const clean = "I built a small web application for my college library. It lets students search for books, reserve them and see the due date. I learned how to design a database and test my code carefully before sharing it with my friends.";
  const a = JSON.parse(run(`JSON.stringify(speechStats(${JSON.stringify(clean)}, 20))`)); assert.equal(a.fillers, 0); assert.ok(a.wpm >= 100 && a.wpm <= 170); assert.ok(a.score >= 70);
  const um = "Um so basically I like built a thing and you know it was like really um good and basically yeah um I mean it worked and like um people liked it basically";
  const b = JSON.parse(run(`JSON.stringify(speechStats(${JSON.stringify(um)}, 0))`)); assert.ok(b.fillers >= 8); assert.ok(b.score < a.score); assert.ok(b.tips.some(t => /filler/.test(t)));
  assert.ok(JSON.parse(run("JSON.stringify(speechStats('hello there', 0))")).tips.some(t => /at least/.test(t)));
  const fast = JSON.parse(run(`JSON.stringify(speechStats(${JSON.stringify(clean)}, 10))`)); assert.ok(fast.tips.some(t => /fast/.test(t)));
  assert.equal(JSON.parse(run("JSON.stringify(speechStats('', 0))")).words, 0);
});
test("grammar check finds common slips, avoids false alarms, and the quick fix is safe", () => {
  const { run } = mk(); const flags = t => JSON.parse(run(`JSON.stringify(grammarCheck(${JSON.stringify(t)}).map(i => i.msg))`));
  const bad = "i dont know alot about this. she have a apple and an book. the the result is more better. Your welcome";
  const m = flags(bad).join(" | "); for (const w of [/apostrophe/, /two words|a lot/, /repeated/, /Use “an”/, /Use “a” before a consonant/, /“more” or “-er”/, /you’re/, /capital letter/]) assert.match(m, w, String(w));
  assert.deepEqual(flags("I was at a university with an hour to spare. You're welcome. It's an MBA. I am here."), []);        // correct English is not flagged
  const fixed = run(`grammarFix(${JSON.stringify("i dont know alot.  it is fine .")})`); assert.equal(fixed, "I don't know a lot. It is fine.");
});
test("vocabulary: words are unique, learning schedules reviews, quiz options are valid", () => {
  const { run } = mk(); assert.equal(run("new Set(CM_VOCAB.map(v => v[0])).size"), run("CM_VOCAB.length")); assert.ok(run("CM_VOCAB.every(v => v[0] && v[1] && v[2].toLowerCase().includes(v[0].slice(0, 5)))"));
  assert.equal(run("vocabNew(5).length"), 5); run("CM().vocab.meticulous = { box: 0, due: '2026-11-30' }; S.comm = CM()"); assert.equal(run("vocabDue().length"), 1); assert.equal(run("vocabNew(100).some(v => v[0] === 'meticulous')"), false);
  run("ACT.cmKnow({ dataset: { w: 'meticulous', ok: '1' } })"); assert.equal(run("CM().vocab.meticulous.box"), 1); assert.equal(run("CM().vocab.meticulous.due"), "2026-12-02");
  run("ACT.cmKnow({ dataset: { w: 'meticulous', ok: '0' } })"); assert.equal(run("CM().vocab.meticulous.box"), 0);
  const q = JSON.parse(run("JSON.stringify((() => { const x = cmQ(CM_VOCAB); return { o: x.opts, w: x.word[1] }; })())")); assert.equal(q.o.length, 4); assert.equal(new Set(q.o).size, 4); assert.ok(q.o.includes(q.w));
});
test("daily challenge, streak without penalties, confidence ticks, sessions and tampered data", () => {
  const { run } = mk(); assert.equal(run("cmStreak()"), 0); run("ACT.cmDone()"); assert.equal(run("cmStreak()"), 1);
  run("CM().done['2026-11-29'] = true; CM().done['2026-11-28'] = true; S.comm = CM()"); assert.equal(run("cmStreak()"), 3);
  const t = mk({ comm: { sessions: [{ d: "x", kind: "<b>k</b>", score: 999, wpm: -5 }], vocab: { meticulous: { box: 99, due: "no" }, "<x>": {} }, done: { bad: true, "2026-11-01": "yes" }, conf: { 0: true, evil: true } } }).run;
  assert.equal(t("CM().sessions[0].score"), 100); assert.equal(t("CM().sessions[0].wpm"), 0); assert.equal(t("CM().vocab.meticulous.box"), 4); assert.equal(t("'<x>' in CM().vocab"), false); assert.equal(t("Object.keys(CM().done).length"), 0); assert.equal(t("Object.keys(CM().conf).join()"), "0");
  for (const tab of ["speak", "grammar", "vocab", "gd", "daily"]) { t(`UI.cmTab = '${tab}'`); const h = t("PAGES.comm()"); assert.ok(h.length > 300, tab); assert.ok(!/<b>k<\/b>/.test(h), tab); }
});
test("analysing a typed answer saves a session; AI feedback is fenced and shown", async () => {
  const { run } = mk({ settings: { mode: "auto", preferred: "groq", providers: { groq: { key: "k", model: "llama-3.3-70b-versatile", enabled: true } } } }, fakeAI({ groq: "Good structure. Improve: be more specific." }));
  run("document.getElementById = id => id === 'csText' ? { value: 'I enjoy building small tools that solve real problems for students. Last semester I made a timetable app and shared it with my class. They used it every day and gave me useful feedback.' } : null"); run("CS.kind = 'Interview'; CS.prompt = 'Tell me about yourself'; ACT.cmCheck()");
  assert.equal(run("CM().sessions.length"), 1); assert.equal(run("CM().sessions[0].kind"), "Interview"); assert.ok(run("CS.result.score") > 0);
  await run("ACT.cmAi()"); assert.match(run("CS.ai"), /Good structure/);
});

test("spoken or typed text is checked, shown as text, and answered in voice (local and AI)", async () => {
  const { run } = mk(); run("globalThis.__said = []; speak = t => __said.push(t)");
  await run("grRun('i dont know alot about this')"); assert.equal(run("UI.cmGr.fixed"), "I don't know a lot about this");
  run("UI.cmTab = 'grammar'"); assert.match(run("PAGES.comm()"), /Corrected/); assert.match(run("PAGES.comm()"), /I don&#39;t know a lot about this/); assert.match(run("PAGES.comm()"), /Reply in voice/);
  assert.equal(run("__said.length"), 1); assert.match(run("__said[0]"), /Here is the corrected version: I don't know a lot about this/);
  await run("grRun('This sentence is fine.')"); assert.match(run("__said[1]"), /no common mistakes/);
  run("UI.cmGr.voice = false"); await run("grRun('i dont know')"); assert.equal(run("__said.length"), 2);                      // voice reply can be switched off
  run("UI.cmGr.voice = true; ACT.cmReplay()"); assert.equal(run("__said.length"), 3); assert.equal(run("CM().sessions.filter(s => s.kind === 'Grammar').length"), 3);
  const t = mk({ settings: { mode: "auto", preferred: "groq", providers: { groq: { key: "k", model: "llama-3.3-70b-versatile", enabled: true } } } }, fakeAI({ groq: "I don't know a lot.\nMain fix: use the apostrophe in don't." }));
  t.run("globalThis.__said = []; speak = x => __said.push(x)"); await t.run("grRun('i dont know alot')");
  assert.match(t.run("UI.cmGr.ai"), /apostrophe/); assert.match(t.run("__said[0]"), /Main fix/);                                  // with an AI connected the AI's reply is shown and spoken
});
test("communication page has no extra clutter and Wellness / Smart Campus are gone", () => {
  const { run } = mk(); const h = run("PAGES.comm()"); assert.ok(!/practice sessions|Voice recognition is done/.test(h));
  assert.equal(run("typeof PAGES.well"), "undefined"); assert.equal(run("typeof PAGES.campus"), "undefined");
});
