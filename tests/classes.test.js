const test = require("node:test"), assert = require("node:assert/strict");
const { make } = require("./harness");
const profile = { name: "Asha", college: "X", semester: "10", goal: "explore", hours: 3, level: "school", board: "CBSE", stream: "" };
const mk = () => make("2026-11-30T10:00:00", { profile }, { features: true, life: true, community: true, scholar: true, intern: true, skills: true, comm: true, hub: true, account: true, admin: true, classes: true });
const user = (role) => `localStorage.setItem(CT, 'tok'); CC.user = { username: 'x_y', name: 'X', college: '', domain: '', skills: [], interests: [], bio: '', dm: 'open', friends: [], stats: {}, role: '${role}', plan: { id: 'free', label: 'Free', until: 0 } }`;
test("classes: signed out asks to sign in; teachers see codes and per-student progress only when shared", () => {
  const { run } = mk();
  assert.match(run("PAGES.classes()"), /Sign in first/);
  run(user("teacher")); run("CLS.list = [{ id: 'c1', name: 'Class 10 A', code: 'AB12CD', teacher: 'x_y', assignments: [{ id: 'a', title: 'Ch 3 quiz', due: '2026-12-10' }], shared: 1, members: [{ username: 'stu1', share: true, progress: { tasksDone: 9, streak: 3, lifeScore: 61, focusHours: 4 } }, { username: 'stu2', share: false, progress: null }] }]");
  const h = run("PAGES.classes()"); assert.match(h, /Join code/); assert.match(h, /AB12CD/); assert.match(h, /Ch 3 quiz/); assert.match(h, /Not sharing/); assert.match(h, /<td>9<\/td>/);
  run(user("student")); run("CLS.list = [{ id: 'c1', name: 'Class 10 A', teacher: 'x_y', assignments: [], mine: { share: false }, members: [] }]");
  const s = run("PAGES.classes()"); assert.match(s, /Join a class/); assert.ok(!/Join code|Create a class/.test(s)); assert.match(s, /Share my progress with my teacher/); assert.ok(!/AB12CD/.test(s));
});
test("classes: a student's summary has only the four shared numbers; XSS in names is escaped", () => {
  const { run } = mk(); run(user("teacher")); run("CLS.list = [{ id: 'c1', name: '<img src=x onerror=alert(1)>', code: 'Z', teacher: 'x_y', assignments: [{ id: 'a', title: '<b>q</b>' }], shared: 0, members: [{ username: '<i>u</i>', share: false, progress: null }] }]");
  const h = run("PAGES.classes()"); assert.ok(!/<img src=x|<b>q<\/b>|<i>u<\/i>/.test(h));
  const sum = JSON.parse(run("JSON.stringify(myProgressSummary())")); assert.deepEqual(Object.keys(sum).sort(), ["focusHours", "lifeScore", "streak", "tasksDone"]);
});

test("teacher notes: teachers can share and remove; students can save a note to their Notes Hub; text is escaped; the teacher card states the limits", () => {
  const { run } = mk();
  run(user("teacher")); run("CLS.list = [{ id: 'c1', name: 'Maths', code: 'Z', teacher: 'x_y', assignments: [], shared: 0, members: [], notes: [{ id: 'n1', title: '<b>Trig</b>', body: 'sin & cos <script>x</script> basics', by: 'x_y', at: 1700000000 }] }]");
  const h = run("PAGES.classes()"); assert.match(h, /Share with class/); assert.match(h, /Remove/); assert.ok(!/<script>x|<b>Trig<\/b>/.test(h));
  run(user("student")); run("CLS.list = [{ id: 'c1', name: 'Maths', teacher: 'x_y', assignments: [], mine: { share: false }, members: [], notes: [{ id: 'n1', title: 'Trig', body: 'sin and cos basics', by: 'x_y', at: 1700000000 }] }]");
  const s = run("PAGES.classes()"); assert.match(s, /Save to my Notes/); assert.ok(!/Share with class/.test(s));
  const before = run("S.notes.length"); run("ACT.clsSaveNote({ dataset: { id: 'c1', n: 'n1' } })"); assert.equal(run("S.notes.length"), before + 1); assert.equal(run("S.notes[0].title"), "Trig"); assert.equal(run("S.notes[0].subject"), "Teacher notes");
  run("CC.user = { username: 'x_y', name: 'X', college: '', domain: '', skills: [], interests: [], bio: '', dm: 'open', friends: [], stats: {}, role: 'student', teacher_request: false }");
  assert.match(run("teacherCard()"), /request access/); run("CC.user.teacher_request = true"); assert.match(run("teacherCard()"), /Waiting for approval/);
  run("CC.user.role = 'teacher'"); const t = run("teacherCard()"); assert.match(t, /Teacher account/); assert.match(t, /Teachers cannot:/); assert.ok(!/request access/.test(t));
});
