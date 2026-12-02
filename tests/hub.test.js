const test = require("node:test"), assert = require("node:assert/strict");
const { make } = require("./harness");
const profile = { name: "Asha", college: "X", semester: "4", goal: "web", hours: 3, level: "college" };
const all = { features: true, life: true, community: true, scholar: true, intern: true, skills: true, comm: true, hub: true };
const mk = (saved = {}, p = profile) => make("2026-11-30T10:00:00", { profile: p, ...saved }, all);

test("directory: every source has a name, description, https link (or a TEXO page) and a valid tag", () => {
  const { run } = mk(); const src = JSON.parse(run("JSON.stringify(HUB_SOURCES)")); const all2 = Object.values(src).flat();
  assert.ok(all2.length >= 30); assert.equal(new Set(all2.map(s => s[2])).size, all2.length);                                        // no duplicate links
  for (const s of all2) { assert.ok(s[0] && s[1].length > 10, s[0]); assert.ok(s[2].startsWith("https://") || s[2].startsWith("#/"), s[2]); assert.ok(["official", "platform", "texo"].includes(s[3])); assert.ok(["both", "school", "college"].includes(s[4])); }
  assert.ok(Object.keys(src).length === 5);
});
test("directory follows the student's level", () => {
  const college = mk().run, school = mk({}, { ...profile, level: "school", semester: "10", board: "CBSE", goal: "explore" }).run;
  const c = college("hubFind()"), s = school("hubFind()");
  assert.match(c, /<b>NPTEL<\/b>/); assert.ok(!/Science Olympiad Foundation/.test(c)); assert.match(s, /Science Olympiad Foundation/); assert.ok(!/<b>NPTEL<\/b>/.test(s)); assert.match(s, /DIKSHA/);
  college("UI.hubQ = 'hackathon'"); const f = college("hubFind()"); assert.match(f, /Smart India Hackathon/); assert.ok(!/Khan Academy/.test(f));
});
test("trust check: official domains, known platforms, shorteners, http and junk", () => {
  const { run } = mk(); const t = l => JSON.parse(run(`JSON.stringify(hubTrust(${JSON.stringify(l)}))`));
  assert.equal(t("https://www.nptel.ac.in/courses").cls, "ok"); assert.equal(t("https://swayam.gov.in/x").cls, "ok"); assert.equal(t("https://devpost.com/hackathons").cls, "ok");
  assert.equal(t("https://bit.ly/abc").cls, "warn"); assert.equal(t("https://chat.whatsapp.com/xyz").cls, "warn"); assert.equal(t("http://random-event.example").cls, "warn");
  assert.equal(t("https://some-unknown-event.com/register").cls, ""); assert.match(t("https://some-unknown-event.com").t, /never pay/); assert.equal(t("javascript:alert(1)").cls, "warn"); assert.equal(t("").t, "No link added.");
  assert.equal(t("https://nptel.ac.in.evil.com/login").cls, "");                                                                    // look-alike domains are not trusted
});
test("tracker: reminders 3 and 1 day before, dropped when completed or deleted; dashboard banner", () => {
  const { run } = mk(); run("HUB().items.unshift({ id: 'h1', title: 'SIH 2026', type: 'Hackathon', date: '2026-12-06', status: 'Registered', remind: true, link: 'https://www.sih.gov.in' }); hubRemind(HUB().items[0])");
  assert.equal(run("S.reminders.filter(r => r.src === 'hub:h1').length"), 2); assert.equal(run("hubUpcoming(7).length"), 1); assert.match(run("PAGES.dashboard()"), /Hackathon: <b>SIH 2026<\/b>/);
  run("HUB().items[0].status = 'Completed'; hubRemind(HUB().items[0])"); assert.equal(run("S.reminders.filter(r => r.src === 'hub:h1').length"), 0); assert.equal(run("hubUpcoming(14).length"), 0);
  run("ACT.hubDel({ dataset: { id: 'h1' } })"); assert.equal(run("HUB().items.length"), 0);
});
test("tampered saved data is cleaned and escaped; every tab renders", () => {
  const { run } = mk({ hub: { items: [{ id: "<x>", title: "<img src=x onerror=alert(1)>", type: "Hack", link: "javascript:1", date: "tomorrow", status: "Hired" }] } });
  assert.equal(run("HUB().items[0].type"), "Event"); assert.equal(run("HUB().items[0].link"), ""); assert.equal(run("HUB().items[0].date"), ""); assert.equal(run("HUB().items[0].status"), "Saved");
  for (const t of ["find", "mine", "verify"]) { run(`UI.hubTab = '${t}'`); const h = run("PAGES.hub()"); assert.ok(h.length > 300, t); assert.ok(!/<img src=x/.test(h), t); }
  assert.match(run("PAGES.hub()"), /does <b>not<\/b> publish an events list/);
});
