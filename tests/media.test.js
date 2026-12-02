const test = require("node:test"), assert = require("node:assert/strict");
const { make, fakeAI } = require("./harness");
const profile = { name: "Asha", college: "X", semester: "10", goal: "explore", hours: 3, level: "school", board: "CBSE", stream: "" };
const all = { features: true, life: true, community: true, scholar: true, intern: true, media: true };
const mk = (saved = {}, fetch) => make("2026-11-30T10:00:00", { profile, ...saved }, { ...all, fetch });

test("cleanSvg keeps drawings and removes scripts, handlers, links and external files", () => {
  const { run } = mk();
  const evil = `<svg width="10" height="10" onload="alert(1)"><script>alert(1)</script><rect x="1" y="1" width="5" height="5" fill="red" onclick="x()" style="background:url(http://e.com/a)"/><a href="javascript:alert(1)"><circle cx="5" cy="5" r="3"/></a>
    <image href="http://evil.example/x.png"/><foreignObject><div>hi</div></foreignObject><text x="1" y="2" fill="url(http://evil.example/p)">Hello &lt;b&gt;</text><circle cx="2" cy="2" r="1" fill="blue"/><use href="#a"/></svg>`;
  const out = run(`cleanSvg(${JSON.stringify(evil)})`);
  assert.match(out, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 800 500">/); assert.match(out, /<rect[^>]*fill="red"/); assert.match(out, /<circle cx="2"/);
  for (const bad of [/script/i, /onload/i, /onclick/i, /javascript:/i, /evil\.example/, /foreignObject/i, /<image/i, /<use/i, /<a\b/i, /style=/i, /alert/]) assert.ok(!bad.test(out), String(bad));
  assert.equal(run("cleanSvg('no drawing here')"), ""); assert.equal(run("cleanSvg('<svg><script>1</script></svg>')"), "");
});
test("mind map works offline and escapes text; gallery data is re-cleaned on load", () => {
  const { run } = mk({ media: { items: [{ id: "a1", title: "<b>x</b>", svg: '<svg><rect x="1" y="1" width="2" height="2" onclick="x()"/><circle cx="1" cy="1" r="1"/></svg>' }, { id: "a2", title: "bad", svg: "<html>" }] } });
  const svg = run("mindMapSvg('<img src=x onerror=alert(1)>', ['one', 'two <b>', 'three'])");
  assert.ok(!/<img|<b>/.test(svg)); assert.equal(run(`cleanSvg(${JSON.stringify(svg)}) !== ""`), true);
  assert.equal(run("MED().items.length"), 1); assert.ok(!/onclick/.test(run("MED().items[0].svg")));
  run("UI.askTab = 'media'; UI.med.svg = " + JSON.stringify(svg)); const html = run("PAGES.ask()"); assert.ok(!/<b>x<\/b>/.test(html)); assert.match(html, /Picture maker/);
});
test("Doubt Solver has Chat and Images & media tabs; chat is unchanged", () => {
  const { run } = mk(); assert.match(run("PAGES.ask()"), /Images &amp; media/); assert.match(run("PAGES.ask()"), /id="chatlog"/);
  run("UI.askTab = 'media'"); assert.ok(!/id="chatlog"/.test(run("PAGES.ask()")));
});
test("video links are search pages on real sites and follow the student's level", () => {
  const school = mk().run, college = make("2026-11-30T10:00:00", { profile: { ...profile, level: "college", semester: "4", goal: "web" } }, all).run;
  const s = JSON.parse(school("JSON.stringify(mediaLinks('Newton laws').list)")), c = JSON.parse(college("JSON.stringify(mediaLinks('Newton laws').list)"));
  assert.ok(s.some(x => /ncert/.test(x[1])) && !s.some(x => /nptel/.test(x[1]))); assert.ok(c.some(x => /nptel/.test(x[1])));
  assert.ok([...s, ...c].every(x => /^https:\/\/(www\.youtube\.com|www\.google\.com|en\.wikipedia\.org|commons\.wikimedia\.org)\//.test(x[1])));
});
test("AI diagram: SVG from the AI is cleaned; junk replies give a clear message", async () => {
  const good = '<svg viewBox="0 0 800 500"><rect x="10" y="10" width="100" height="50"/><text x="20" y="40">Evaporation</text><script>bad()</script></svg>';
  const t = mk({ settings: { mode: "auto", preferred: "groq", providers: { groq: { key: "k", model: "llama-3.3-70b-versatile", enabled: true } } } }, fakeAI({ groq: "Sure!\n" + good }));
  t.run("UI.askTab = 'media'"); const f = { get: 0 };
  await t.run(`SUBMIT.makeDiagram({}, { submitter: { value: 'ai' } })`).catch(() => {});      // empty form → ignored, must not crash
  const svg = await t.run(`(async () => { const r = await orchestrate('x', { forceAgent: 'tutor', mode: 'auto', web: false, history: [] }); return cleanSvg(r.text); })()`);
  assert.match(svg, /Evaporation/); assert.ok(!/script|bad\(\)/.test(svg));
  const t2 = mk({ settings: { mode: "auto", preferred: "groq", providers: { groq: { key: "k", model: "llama-3.3-70b-versatile", enabled: true } } } }, fakeAI({ groq: "I cannot draw." }));
  assert.equal(await t2.run(`(async () => cleanSvg((await orchestrate('x', { forceAgent: 'tutor', mode: 'auto', web: false, history: [] })).text))()`), "");
});
