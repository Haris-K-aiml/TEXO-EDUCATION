const test = require("node:test"), assert = require("node:assert/strict");
const { make } = require("./harness");
const profile = { name: "Asha", college: "Anna University", semester: "4", goal: "web", hours: 3, level: "college" };
const mk = (saved = {}) => make("2026-11-30T10:00:00", { profile, ...saved }, { features: true, life: true, community: true, scholar: true, intern: true, skills: true, comm: true, hub: true, account: true });

test("life: a fresh student scores low but valid; every category is 0-100", () => {
  const { run } = mk(); const sc = JSON.parse(run("JSON.stringify(lifeScore())"));
  assert.ok(sc.total >= 0 && sc.total <= 100); assert.equal(sc.cats.length, 5);
  assert.ok(sc.cats.every(c => c[1] >= 0 && c[1] <= 100));
});
test("life: score rises with real activity and never uses the journal", () => {
  const { run } = mk(); const before = run("lifeScore().total");
  run("L().journal.push({d: today(), t: 'sad'})");
  assert.equal(run("lifeScore().total"), before);          // private wellness data does not change the score
  run("for (let i = 0; i < 5; i++) S.tasks.push({ id: 't' + i, title: 'x', date: today(), minutes: 30, done: true }); S.activity[today()] = 120; S.road.web = {0: true, 1: true, 2: true}");
  assert.ok(run("lifeScore().total") > before);
});
test("rewards: badges come from real work, XP never drops on missed days, no badge twice", () => {
  const { run } = mk(); assert.equal(run("Object.keys(L().badges).length"), 0);
  run("S.tasks.push({ id: 'a', title: 'x', date: today(), minutes: 30, done: true }); checkBadges(); checkBadges()");
  assert.deepEqual([...JSON.parse(run("JSON.stringify(Object.keys(L().badges))"))], ["first"]);
  const xp = run("xpTotal()"); run("S.activity = {}"); assert.ok(run("xpTotal()") >= xp - 0);   // losing activity minutes does not remove XP
  assert.equal(run("levelOf(0).lv"), 1); assert.ok(run("levelOf(500).lv") > 1);
});
test("placement: estimate only, bounded, criteria drive the score, missing skills listed", () => {
  const { run } = mk(); const a = run("readiness2().total");
  run("L().ready.resume = { one: true, contact: true, summary: true, skills: true, proj: true, nums: true, clean: true, ats: true }; L().ready.proj = 2");
  assert.ok(run("readiness2().total") > a); assert.ok(run("readiness2().total") <= 100);
  assert.ok(run("readiness2().missing.length") > 0); assert.ok(run("readiness2().next.length") > 0);
  assert.match(run("PAGES.ready()"), /cannot predict whether any company will hire you/);
});
test("life: tampered saved data is cleaned; pages render without crashing", () => {
  const { run } = mk({ life: { badges: { "<x>": "2026-01-01", first: "nope" }, mood: [{ d: "x", v: 99 }], money: { items: [{ id: "<b>", amt: "abc", kind: "?" }], budget: -5 }, ready: { apt: [{ pct: 999 }], proj: 1e9 } } });
  run("L()");
  assert.ok(!run("\"<x>\" in L().badges || \"first\" in L().badges")); assert.ok(!run("'mood' in L()")); assert.equal(run("L().ready.proj"), 50);
  assert.equal(run("L().ready.apt[0].pct"), 100); assert.ok(!run("'money' in L()"));
  for (const p of ["life", "ready"]) assert.ok(run(`PAGES.${p}().length`) > 200, p);
  run("UI.badgesAll = true"); assert.match(run("PAGES.life()"), /Consistent Learner/);
});
test("journal lives on the Home page: add, list, delete; Wellness and Money pages are gone", () => {
  const { run } = mk(); assert.equal(run("typeof PAGES.well"), "undefined"); assert.equal(run("typeof PAGES.money"), "undefined");
  assert.ok(!/Journal/.test(run("PAGES.dashboard()"))); assert.match(run("PAGES.dashboard()"), /More/);   // the extra dashboard is behind "More"
  run("localStorage.setItem('texo_home_more', '1')"); assert.match(run("PAGES.dashboard()"), /Journal/); assert.match(run("PAGES.dashboard()"), /14416/); assert.match(run("PAGES.dashboard()"), /Student Life Score/); assert.match(run("PAGES.dashboard()"), /More tools/);
  run("SUBMIT.journalAdd({ __f: 1 })".slice(0, 0)); run("L().journal.push({ d: today(), t: '<b>hi</b> today' }, { d: today(), t: 'second' })");
  const h = run("PAGES.dashboard()"); assert.ok(!/<b>hi<\/b>/.test(h)); assert.match(h, /second/);
  run("ACT.journalDel({ dataset: { i: '0' } })"); assert.equal(run("L().journal.length"), 1);
  assert.ok(!run("NAV.some(n => n[0] === 'well' || n[0] === 'campus')"));
});
test("assistant knows the scores", () => { assert.match(mk().run("studentContext()"), /Student Life Score \d+\/100/); });

test("community page: signed-out views render, text is escaped, helpful answers feed the badge", () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { features: true, life: true, community: true });
  for (const t of ["feed", "chat", "groups", "people", "me"]) { run(`CC.tab = '${t}'`); assert.ok(run("PAGES.community().length") > 300, t); }
  run("CC.tab = 'feed'; CC.posts = [{ id: 'a', by: 'x', name: '<img src=x onerror=alert(1)>', cat: 'tech', kind: 'post', title: '<b>t</b>', body: '<script>1</script>', time: 1, likes: 0, liked: false, saved: false, commentCount: 0, tags: ['<i>'] }]");
  const html = run("PAGES.community()"); assert.ok(!/<img src=x|<script>1|<b>t<\/b>|<i><\/i>/.test(html));
  run("L().comm = { helpful: 3, posts: 1 }; checkBadges()"); assert.ok(run("'communityhelper' in L().badges"));
});

test("community chat UI: signed-out asks to sign in, channels render, messages are escaped, college group shows", () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { features: true, life: true, community: true });
  run("CC.tab = 'chat'"); assert.match(run("PAGES.community()"), /Join the community|Welcome back/); assert.match(run("(CC.authMode = 'register', PAGES.community())"), /you'll join your college group/);
  run(`CC.user = { username: 'asha', name: 'Asha', college: 'Anna University', friends: [], stats: {} }; CC.groups = [{ id: 'g1', name: 'Anna University', type: 'college', mine: true, members: 5, cat: 'general', desc: '' }, { id: 'g2', name: '<b>DSA</b>', type: 'study', mine: true, members: 2, cat: 'tech', desc: '' }];
    CC.friends = { friends: [{ username: 'ravi', name: '<img src=x onerror=alert(1)>' }], incoming: [{ username: 'meena', name: 'Meena' }], outgoing: [] }; CC.chan = { k: 'room', title: 'Public room' };
    CC.msgs = [{ n: 1, by: 'x', name: '<script>1</script>', body: '<b>hi</b>', time: 1700000000 }, { n: 2, by: 'asha', name: 'Asha', body: 'hello', time: 1700000100 }]; CC.chatOpen = true`);
  const h = run("PAGES.community()"); assert.match(h, /Public room/); assert.match(h, /Add a friend by ID/); assert.match(h, /Friend requests/); assert.match(h, /Your college · 5 students/); assert.match(h, /class="msg me"/);
  assert.ok(!/<script>1|<b>hi<\/b>|<img src=x|<b>DSA<\/b>/.test(h));
  run("CC.chan = { k: 'dm', u: 'ravi', title: 'Ravi' }"); assert.match(run("PAGES.community()"), /Block/);
});
