/* TEXO – Classes (school dashboard). Teachers create a class and share its code; students join with the code and choose what to share.
 * Students' progress is only sent when they turn sharing on, and only the four summary numbers are sent. */

ICONS.classes = '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8M12 18v3M7 9h10M7 13h6"/>';
NAV.splice(NAV.findIndex(n => n[0] === "reminders"), 0, ["classes", "Classes", "classes"]);
NAV_SHORT.classes = "Classes";

const CLS = { list: null, err: "", busy: false, open: null };
const teacherMe = () => CC.user?.role === "teacher";

async function clsLoad() {
  CLS.err = ""; try { if (!CC.user && localStorage.getItem(CT)) CC.user = await capi("GET", "me"); if (CC.user) CLS.list = await capi("GET", "classes"); } catch (e) { CLS.err = e.message; }
  if (route() === "classes") render();
}
after.classes = () => { if (CLS.list === null && !CLS.busy) clsLoad(); };

/* the four numbers a student may share — taken from their own TEXO data on this device */
function myProgressSummary() {
  const st = stats(), a = lifeScore();
  return { tasksDone: st.tasksDone, streak: st.streak, lifeScore: a.total, focusHours: Math.round(S.focus.minutes / 6) / 10 };
}

function noteList(c, teacher) {
  const notes = (c.notes || []).map(n => `<li class="notecard"><div class="row between wrap"><b>${esc(n.title)}</b><small class="muted">${new Date(n.at * 1000).toLocaleDateString()}</small></div><div class="md small">${md(n.body)}</div>
      <div class="row gap wrap">${teacher ? `<button class="btn ghost danger sm" data-act="clsNoteDel" data-id="${c.id}" data-n="${esc(n.id)}">Remove</button>` : `<button class="btn ghost sm" data-act="clsSaveNote" data-id="${c.id}" data-n="${esc(n.id)}">＋ Save to my Notes</button>`}</div></li>`).join("");
  return `<h4>Shared notes</h4>${notes ? `<ul class="list notelist">${notes}</ul>` : "<p class='muted small'>No notes yet.</p>"}
    ${teacher ? `<form data-submit="clsNote" data-id="${c.id}" class="stack"><input name="title" required minlength="3" maxlength="120" placeholder="Note title" aria-label="Note title"><textarea name="body" required minlength="10" maxlength="6000" rows="4" placeholder="Write the note (plain text or simple markdown)" aria-label="Note text"></textarea><button class="btn ghost sm">Share with class</button></form>` : ""}`;
}
PAGES.classes = () => {
  const signed = !!(CC.user || localStorage.getItem(CT));
  if (!signed) return head("Classes", "Classes", "") + `<section class="card narrowcard"><h3>Sign in first</h3><p class="muted small">Classes use your TEXO account. Sign in or create one in Community — it needs only an ID and password.</p><a class="btn" href="#/community" data-act="cTab" data-v="me">Go to sign in</a></section>`;
  if (CLS.list === null) return head("Classes", "Classes", "") + `<p class="muted">Loading…</p>${CLS.err ? `<p class="warn" role="alert">${esc(CLS.err)}</p>` : ""}`;
  const err = CLS.err ? `<p class="warn" role="alert">${esc(CLS.err)}</p>` : "";
  if (teacherMe()) return head("Classes", "Your classes", "") + err + `
    <section class="card"><h3>Create a class</h3><form data-submit="clsCreate" class="row gap wrap"><input name="name" required maxlength="60" placeholder="e.g. Class 10 A — Maths" aria-label="Class name"><button class="btn sm">Create</button></form>
    <small class="muted">Students join with the code shown on the class card. They see only what they choose to share.</small></section>
    ${CLS.list.map(c => `<section class="card"><div class="row between wrap"><h3>${esc(c.name)}</h3><span class="pill">Join code <b>${esc(c.code)}</b></span></div>
      <p class="small muted">${c.members.length} student${c.members.length === 1 ? "" : "s"} · ${c.shared} sharing progress</p>
      ${c.members.length ? `<table class="toptable"><thead><tr><th>Student</th><th>Tasks done</th><th>Streak</th><th>Life score</th><th>Focus h</th></tr></thead><tbody>${c.members.map(m => m.share && m.progress ? `<tr><td>@${esc(m.username)}</td><td>${m.progress.tasksDone}</td><td>${m.progress.streak} d</td><td>${m.progress.lifeScore}</td><td>${m.progress.focusHours}</td></tr>` : `<tr><td>@${esc(m.username)}</td><td colspan="4" class="muted">Not sharing</td></tr>`).join("")}</tbody></table>` : "<p class='muted small'>No students yet — share the code.</p>"}
      <h4>Assignments</h4><ul class="list">${c.assignments.map(a => `<li><span class="small"><b>${esc(a.title)}</b>${a.due ? ` · due ${esc(a.due)}` : ""}</span></li>`).join("") || "<li class='muted small'>None yet</li>"}</ul>
      ${noteList(c, true)}
      <form data-submit="clsAssign" data-id="${c.id}" class="row gap wrap"><input name="title" required maxlength="120" placeholder="New assignment" aria-label="Assignment title"><input type="date" name="due" aria-label="Due date"><button class="btn ghost sm">Add</button></form>
      <button class="btn ghost danger sm" data-act="clsDelete" data-id="${c.id}">Delete class</button></section>`).join("")}`;
  // student
  return head("Classes", "Your classes", "") + err + `
    <section class="card"><h3>Join a class</h3><form data-submit="clsJoin" class="row gap wrap"><input name="code" required maxlength="10" placeholder="Class code from your teacher" aria-label="Class code" style="text-transform:uppercase"><button class="btn sm">Join</button></form></section>
    ${CLS.list.map(c => `<section class="card"><h3>${esc(c.name)}</h3><p class="small muted">Teacher: @${esc(c.teacher)}</p>
      <label class="chk"><input type="checkbox" data-change="clsShare" data-id="${c.id}" ${c.mine && c.mine.share ? "checked" : ""}> Share my progress with my teacher (tasks done, streak, life score and focus hours only)</label>
      ${c.mine && c.mine.share ? `<button class="btn ghost sm" data-act="clsSendNow" data-id="${c.id}">Update what my teacher sees</button>` : ""}
      ${c.assignments.length ? `<h4>Assignments</h4><ul class="list">${c.assignments.map(a => `<li><span class="small"><b>${esc(a.title)}</b>${a.due ? ` · due ${esc(a.due)}` : ""}</span></li>`).join("")}</ul>` : ""}
      ${noteList(c, false)}</section>`).join("") || "<div class='card muted center'>You haven't joined a class yet.</div>"}`;
};
async function clsSendShare(id, on) {
  const r = await capi("POST", `classes/${id}/share`, { on });
  if (on) await capi("POST", `classes/${id}/progress`, myProgressSummary());
  return r;
}
Object.assign(ACT, {
  clsDelete: el => { if (!confirm("Delete this class? Students will lose access to its assignments.")) return; cdo(async () => { await capi("DELETE", "classes/" + el.dataset.id); await clsLoad(); }, "Class deleted"); },
  clsSendNow: el => cdo(async () => { await capi("POST", `classes/${el.dataset.id}/progress`, myProgressSummary()); toast("Your teacher now sees your latest progress ✓"); await clsLoad(); })
});
Object.assign(ACT, {
  clsNoteDel: el => cdo(async () => { await capi("DELETE", `classes/${el.dataset.id}/notes/${el.dataset.n}`); await clsLoad(); }, "Note removed"),
  clsSaveNote: el => { const c = (CLS.list || []).find(x => x.id === el.dataset.id), n = c && (c.notes || []).find(x => x.id === el.dataset.n); if (!n) return; S.notes.unshift({ id: uid(), title: n.title.slice(0, 120), subject: "Teacher notes", semester: String(S.profile.semester), body: String(n.body).slice(0, 100000), tags: ["teacher"], own: true, saved: false, updated: Date.now() }); save(); toast("Saved to your Notes Hub ✓"); }
});
Object.assign(SUBMIT, {
  clsNote: f => cdo(async () => { const d = Object.fromEntries(new FormData(f)); await capi("POST", `classes/${f.dataset.id}/notes`, d); f.reset(); toast("Shared with your class ✓"); await clsLoad(); }),
  clsCreate: f => cdo(async () => { const r = await capi("POST", "classes/create", { name: new FormData(f).get("name") }); toast(`Class created — join code ${r.code}`); await clsLoad(); }),
  clsJoin: f => cdo(async () => { const r = await capi("POST", "classes/join", { code: new FormData(f).get("code") }); toast(`Joined ${r.joined} ✓`); await clsLoad(); }),
  clsAssign: f => cdo(async () => { const d = Object.fromEntries(new FormData(f)); await capi("POST", `classes/${f.dataset.id}/assign`, d); toast("Assignment added ✓"); await clsLoad(); })
});
document.addEventListener("change", e => {
  if (e.target.dataset?.change !== "clsShare") return;
  const on = e.target.checked, id = e.target.dataset.id;
  cdo(async () => { await clsSendShare(id, on); toast(on ? "Sharing on — your teacher sees your summary" : "Sharing off — your summary was removed"); await clsLoad(); });
});
