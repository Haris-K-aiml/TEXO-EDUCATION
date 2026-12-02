const test = require("node:test"), assert = require("node:assert/strict");
const { make } = require("./harness");
const profile = { name: "Asha Kumar", college: "Anna University", semester: "4", goal: "web", hours: 3, level: "college" };
const all = { features: true, life: true, community: true, scholar: true, intern: true, skills: true, comm: true, hub: true, account: true };
const mk = (saved = {}, p = profile) => make("2026-11-30T10:00:00", { profile: p, ...saved }, all);

test("profile page shows your info read-only (no form fields) with a link to Settings", () => {
  const { run } = mk({ life: { cid: "asha_k" } }); const h = run("PAGES.life()");
  assert.match(h, /Asha Kumar/); assert.match(h, /College student · Anna University · Semester 4/); assert.match(h, /Web Developer/); assert.match(h, /@asha_k/); assert.match(h, /href="#\/settings"/);
  assert.ok(!/<input|<select|<textarea|<form/.test(h), "the profile page has nothing to type into");
  const school = mk({}, { ...profile, level: "school", college: "GHSS Salem", semester: "10", board: "CBSE", goal: "explore" }).run("PAGES.life()"); assert.match(school, /School student · GHSS Salem · Class 10 · CBSE/);
});
test("profile keeps only the important progress: score, categories, next steps, level, badges — no challenges or chart", () => {
  const { run } = mk(); const h = run("PAGES.life()");
  for (const w of [/Student Life Score/, /Progress/, /Next steps/, /Level 1/, /Badges/, /day streak/]) assert.match(h, w);
  assert.ok(!/Challenges|Week: |Month: |Progress over time|lchart/.test(h));
  assert.equal(run("NAV.find(n => n[0] === 'life')[1]"), "Profile");
  run("S.tasks.push({ id: 'a', title: 'x', date: today(), minutes: 30, done: true })"); assert.match(run("PAGES.life()"), /Earned 2026-11-30/);       // earned badges show first
});
test("settings is where things change: profile, community account, password, notifications, feedback, reset", () => {
  const { run } = mk(); const h = run("PAGES.settings()");
  for (const w of [/Account, privacy & help/, /name="college"/, /Community account/, /Notifications/, /Send feedback/, /Erase all data on this device/, /data-submit="profile"/]) assert.match(h, w, String(w));
  assert.match(h, /Create a free TEXO account/); assert.match(h, /data-submit="cAuth"/);     // signed out: sign-in form in Settings                                                    // no token → invitation, no password form
  assert.ok(!/Change password/.test(h));
  run("localStorage.setItem(CT, 'tok'); CC.user = { username: 'asha_k', name: 'Asha', college: 'Anna University', domain: 'CSE', skills: ['python'], interests: [], bio: '<b>x</b>', dm: 'friends', friends: [], stats: {} }");
  const s = run("PAGES.settings()"); assert.match(s, /@asha_k/); assert.match(s, /Change password/); assert.match(s, /option value="friends" selected/); assert.match(s, /name="old"/); assert.ok(!/<b>x<\/b>/.test(s));
});
test("community Me tab is read-only too", () => {
  const { run } = mk(); run("CC.user = { username: 'asha_k', name: 'Asha', college: 'Anna University', domain: '', skills: ['python'], interests: [], bio: '', dm: 'open', friends: [], blocked: [], stats: {} }; CC.tab = 'me'");
  const h = run("PAGES.community()"); assert.match(h, /@asha_k/); assert.match(h, /Change in Settings/); assert.ok(!/data-submit="cProfile"|name="college"/.test(h));
});
test("password change checks the two new passwords match before calling the server; reset needs two confirmations", async () => {
  const { run } = mk(); run("globalThis.__calls = []; localStorage.setItem(CT, 'tok'); CC.user = { username: 'a_b', name: 'A', college: '', domain: '', skills: [], interests: [], bio: '', dm: 'open', friends: [], stats: {} }; capi = async (m, p, b) => { __calls.push(m + ' ' + p); return {}; }");
  await run("SUBMIT.acctPassword({ reset() {}, __x: 1 }.constructor && { reset() {} })").catch(() => {});
  run("globalThis.FormData = class { constructor() { this.d = { old: 'oldpass123', new: 'newpass1234', again: 'different123' }; } get(k) { return this.d[k]; } *[Symbol.iterator]() { yield* Object.entries(this.d); } }");
  await run("SUBMIT.acctPassword({ reset() {} })"); assert.equal(run("__calls.length"), 0); assert.match(run("CC.err"), /don't match/);
  run("globalThis.FormData = class { constructor() { this.d = { old: 'oldpass123', new: 'newpass1234', again: 'newpass1234' }; } get(k) { return this.d[k]; } *[Symbol.iterator]() { yield* Object.entries(this.d); } }");
  await run("SUBMIT.acctPassword({ reset() {} })"); assert.deepEqual([...JSON.parse(run("JSON.stringify(__calls)"))], ["POST password"]);
  let asked = 0; run("globalThis.__asked = 0; confirm = () => (++__asked, __asked === 1); localStorage.setItem('keep', '1')"); run("ACT.resetAll()"); assert.equal(run("localStorage.getItem('keep')"), "1");   // second confirmation refused → nothing erased
});

test("admin screen: asks for the key, shows reported items escaped, key stays out of saved data", () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { ...all, admin: true });
  run("globalThis.sessionStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } }");
  assert.match(run("PAGES.admin()"), /Enter the admin key/); assert.match(run("PAGES.settings()"), /Open moderator tools/);
  run("sessionStorage.setItem(AK, 'secret-key'); AD.data = { counts: { users: 2, posts: 1, groups: 1, room: 0 }, users: [{ username: 'bad_one', name: '<b>x</b>', college: '', joined: '2026-11-01', banned: true, posts: 1 }], posts: [{ id: 'abcd', by: 'bad_one', title: '<img src=x onerror=alert(1)>', body: '<script>1</script>', reports: 3, hidden: true }], room: [] }");
  const h = run("PAGES.admin()"); assert.match(h, /Restore/); assert.match(h, /Unban/); assert.ok(!/<img src=x|<script>1|<b>x<\/b>/.test(h));
  assert.ok(!run("JSON.stringify(S)").includes("secret-key")); run("ACT.adminLock()"); assert.match(run("PAGES.admin()"), /Enter the admin key/);
});

test("moderator option is visible only on the computer running the server", () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { ...all, admin: true });
  assert.match(run("PAGES.settings()"), /Open moderator tools/);                                         // localhost = the server PC
  run("location.hostname = '192.168.1.20'"); assert.ok(!/Moderator/.test(run("PAGES.settings()"))); assert.match(run("PAGES.admin()"), /only be opened on the computer that runs/); assert.ok(!/Enter the admin key/.test(run("PAGES.admin()")));
  run("location.hostname = 'texo.example.com'"); assert.ok(!/Open moderator tools/.test(run("PAGES.settings()")));
});

test("review fixes: '$' in user text can't corrupt Home; bad saved elements don't wipe data; bad restores are refused", () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { ...all, admin: true });
  run("localStorage.setItem('texo_home_more', '1'); L().journal.push({ d: today(), t: \"paid $' $& $` $$ for books\" }); HUB().items.unshift({ id: 'h1', title: \"Win $& $'\", type: 'Hackathon', date: addDays(today(), 2), status: 'Saved', remind: false })");
  const h = run("PAGES.dashboard()"); assert.equal((h.match(/<div class="grid g3">/g) || []).length, 1); assert.match(h, /paid \$&#39; \$&amp; \$` \$\$ for books/); assert.match(h, /Win \$&amp; \$&#39;/);
  const bad = make("2026-11-30T10:00:00", { profile, tasks: [null, { id: "t1", title: "keep me", date: "2026-11-30", minutes: 30, done: false }, 5, []], subjects: [null], notes: [null, "x"], threads: [null] }, all);
  assert.equal(bad.run("S.profile.name"), "Asha Kumar"); assert.equal(bad.run("S.tasks.length"), 1); assert.equal(bad.run("S.tasks[0].title"), "keep me");
  const keep = make("2026-11-30T10:00:00", { profile }, all); keep.run("globalThis.__bad = { profile: null, tasks: 'x', settings: 5, notes: [[], null, 3], threads: {}, reminders: [null] }");
  assert.doesNotThrow(() => keep.run("sanitizeState(JSON.parse(JSON.stringify({ ...defaults(), ...__bad, profile: { ...defaults().profile, ...__bad.profile } })))"));       // odd backups are cleaned, never crash
  assert.equal(keep.run("S.profile.name"), "Asha Kumar");
});

test("subscription card: sign-in prompt when signed out; trial offer once; days left; Pro is not sold yet", () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { ...all, admin: true });
  assert.match(run("subscriptionCard()"), /Create a free TEXO account/); assert.match(run("PAGES.settings()"), /Account/); assert.ok(!/Subscription/.test(run("PAGES.settings()")));
  run("localStorage.setItem(CT, 'tok'); CC.user = { username: 'asha_k', name: 'A', college: '', domain: '', skills: [], interests: [], bio: '', dm: 'open', friends: [], stats: {}, plan: { id: 'free', label: 'Free plan', until: 0, trial_used: false } }");
  const free = run("subscriptionCard()"); assert.match(free, /Signed in/); assert.ok(!/Start 14-day free trial|Upgrade to Pro/.test(free));
  run("CC.user.plan = { id: 'trial', label: 'Free trial', until: Math.floor(Date.now() / 1000) + 3 * 86400, trial_used: true }");
  const trial = run("subscriptionCard()"); assert.match(trial, /Signed in/); assert.ok(!/Start 14-day free trial|Free trial · 3 days/.test(trial));    // no plan text in Settings any more
});

test("AI is locked on the free plan and open on trial/Pro; sync buttons appear only on trial/Pro; API keys are never synced", async () => {
  const withKey = { ...profile }; const t = make("2026-11-30T10:00:00", { profile: withKey, settings: { mode: "auto", preferred: "groq", providers: { groq: { key: "SECRET-KEY-123", model: "llama-3.3-70b-versatile", enabled: true } } } }, { ...all, admin: true, fetch: async () => { throw new Error("no network"); } });
  assert.equal(t.run("aiAllowed()"), false);
  await assert.rejects(t.run("orchestrate('hi', { forceAgent: 'tutor', mode: 'auto', web: false, history: [] })"), /free trial and TEXO Pro/);
  t.run("localStorage.setItem(CT, 'tok'); CC.user = { username: 'a_b', name: 'A', college: '', domain: '', skills: [], interests: [], bio: '', dm: 'open', friends: [], stats: {}, plan: { id: 'free', label: 'Free plan', until: 0, trial_used: false } }");
  assert.ok(!/Back up now/.test(t.run("subscriptionCard()")));
  t.run("CC.user.plan = { id: 'trial', label: 'Free trial', until: Math.floor(Date.now() / 1000) + 86400, trial_used: true }");
  assert.equal(t.run("aiAllowed()"), true); assert.match(t.run("subscriptionCard()"), /Back up now/);
  assert.equal(JSON.parse(t.run("JSON.stringify(syncCopy().settings.providers)")).groq.key, "");                  // keys stripped from the copy
  assert.ok(!t.run("JSON.stringify(syncCopy())").includes("SECRET-KEY-123"));
  assert.ok(t.run("JSON.stringify(S)").includes("SECRET-KEY-123"));                                                  // still kept on this device
});

test("managed AI: used only for trial/Pro students without their own key; the browser never holds a provider key for it", () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { ...all, admin: true });
  run("localStorage.setItem(CT, 'tok'); CC.user = { username: 'a_b', name: 'A', college: '', domain: '', skills: [], interests: [], bio: '', dm: 'open', friends: [], stats: {}, plan: { id: 'free', label: 'Free plan', until: 0, trial_used: false } }; CC.managed = { available: true, allowed: false }");
  assert.deepEqual([...JSON.parse(run("JSON.stringify(connectedProviders())"))], []);                                  // free: no managed AI
  run("CC.user.plan = { id: 'trial', label: 'Free trial', until: Math.floor(Date.now() / 1000) + 86400, trial_used: true }; CC.managed = { available: true, allowed: true }");
  assert.deepEqual([...JSON.parse(run("JSON.stringify(connectedProviders())"))], ["groq"]);
  assert.equal(run("compatUrl('groq', 'chat/completions', 'managed')"), "api/managed/chat/completions");
  assert.equal(run("compatHeaders('groq', 'managed')['x-community-token']"), "tok");
  assert.equal(run("compatHeaders('groq', 'managed').authorization"), undefined);
  run("CC.managed = { available: false, allowed: true }"); assert.deepEqual([...JSON.parse(run("JSON.stringify(connectedProviders())"))], []);   // not set up on this server
});

test("automatic sync: asks before overwriting newer cloud data; never runs on the free plan; restore marks the device as up to date", () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { ...all, admin: true });
  assert.equal(run("syncNeedsChoice(1000, 900)"), true); assert.equal(run("syncNeedsChoice(900, 900)"), false); assert.equal(run("syncNeedsChoice(0, 0)"), false); assert.equal(run("syncNeedsChoice(1000, undefined)"), true);
  run("localStorage.setItem(CT, 'tok'); CC.user = { username: 'a_b', name: 'A', college: '', domain: '', skills: [], interests: [], bio: '', dm: 'open', friends: [], stats: {}, plan: { id: 'free', label: 'Free plan', until: 0, trial_used: false } }");
  run("scheduleAutoSync()"); assert.equal(run("AUTO.timer"), null);                    // free: nothing scheduled
  run("CC.user.plan = { id: 'trial', label: 'Free trial', until: Math.floor(Date.now() / 1000) + 86400, trial_used: true }; AUTO.conflict = true");
  assert.match(run("subscriptionCard()"), /Choose which copy to keep/); assert.match(run("subscriptionCard()"), /Use the cloud copy/);
  run("AUTO.conflict = false"); assert.ok(!/Choose which copy to keep/.test(run("subscriptionCard()")));
});

test("admin screen lists teacher requests with approve/decline and current teachers", () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { ...all, admin: true });
  run("globalThis.sessionStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } }; sessionStorage.setItem(AK, 'k'); AD.data = { counts: { users: 2, posts: 0, groups: 0, room: 0 }, users: [{ username: 'req_one', name: '<b>R</b>', college: '', joined: '2026-11-01', banned: false, posts: 0, teacher: false, teacher_request: true }, { username: 'tch_one', name: 'T', college: '', joined: '2026-11-01', banned: false, posts: 0, teacher: true, teacher_request: false }], posts: [], room: [] }");
  const h = run("PAGES.admin()"); assert.match(h, /Teacher requests \(1\)/); assert.match(h, /Approve/); assert.match(h, /Decline/); assert.match(h, /Teachers \(1\)/); assert.match(h, /Remove teacher access/); assert.ok(!/<b>R<\/b>/.test(h));
  run("AD.data.users[0].teacher_request = false"); assert.match(run("PAGES.admin()"), /No requests waiting/);
});

test("changing college in Settings reaches the Community even when the community profile isn't loaded yet", async () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { ...all, admin: true });
  run("globalThis.__calls = []; globalThis.FormData = class { constructor() { this.d = { name: 'Asha', college: 'Delhi University', semester: '4', goal: 'web', hours: '3', level: 'college' }; } get(k) { return this.d[k]; } *[Symbol.iterator]() { yield* Object.entries(this.d); } }; localStorage.setItem(CT, 'tok'); CC.user = null; capi = async (m, p, b) => { __calls.push(m + ' ' + p); return m === 'GET' ? { username: 'a_b', name: 'Asha', college: 'Anna University', domain: '', skills: [], interests: [], bio: '', dm: 'open', plan: { id: 'free' } } : { username: 'a_b', college: b.college, plan: { id: 'free' } }; }");
  await run("SUBMIT.profile({ __x: 1 })");
  assert.deepEqual([...JSON.parse(run("JSON.stringify(__calls)"))], ["GET me", "POST me"]);
  assert.equal(run("CC.user.college"), "Delhi University");
});

test("after saving the profile, only the semester is editable in Settings; the semester change keeps the other fields", async () => {
  const { run } = make("2026-11-30T10:00:00", { profile }, { ...all, admin: true });
  run("globalThis.FormData = class { constructor() { this.d = { name: 'Asha', college: 'Anna University', semester: '5', goal: 'web', hours: '3', level: 'college' }; } get(k) { return this.d[k]; } *[Symbol.iterator]() { yield* Object.entries(this.d); } }");
  run("S.profile.locked = true"); const h = run("PAGES.settings()");
  const block = h.slice(h.indexOf('data-submit="profile"'), h.indexOf('</form>', h.indexOf('data-submit="profile"')));
  assert.match(block, /name="college"[^>]*disabled/); assert.match(block, /name="name"[^>]*disabled/); assert.match(block, /name="hours"[^>]*disabled/);
  assert.ok(!/name="semester"[^>]*disabled/.test(block)); assert.match(block, /locked after saving/); assert.match(block, /type="button"[^>]*disabled/);
  run("S.profile.college = 'Anna University'; S.profile.name = 'Asha'"); await run("SUBMIT.profile({ __x: 1 })");
  assert.equal(run("S.profile.semester"), "5"); assert.equal(run("S.profile.college"), "Anna University"); assert.equal(run("S.profile.name"), "Asha");
});
