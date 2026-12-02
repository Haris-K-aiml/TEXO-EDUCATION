/* TEXO – Settings: the one place where you CHANGE things (profile, college, community account, password, notifications, feedback, reset).
 * The Profile page only shows your information. */

const SETTINGS_HEAD = /<header class="page-head">[\s\S]*?<\/header>/;
const _settings = PAGES.settings;
PAGES.settings = () => {
  let h = _settings();
  h = h.replace(SETTINGS_HEAD, () => head("Settings", "Account, privacy & help"));
  const extra = accountCards();
  const i = h.indexOf("</section>");                       // your Profile card stays first, the new cards follow it
  return i > 0 ? h.slice(0, i + 10) + extra + h.slice(i + 10) : h + extra;
};
function accountCards() {
  const u = CC.user, signed = !!localStorage.getItem(CT);
  const community = !signed ? ""                                        // the Account card above has the sign-in form
    : !u ? `<p class="muted small">Loading your community account…</p>`
    : `<p class="small">Signed in as <b>@${esc(u.username)}</b> · ${esc(u.college || "no college added")}</p>
      <form class="form" data-submit="acctCommunity"><label class="field">Display name<input name="name" maxlength="40" value="${esc(u.name)}"></label><label class="field">Course / domain<input name="domain" maxlength="60" value="${esc(u.domain)}"></label>
        <label class="field">Skills (comma separated)<input name="skills" value="${esc(tagsOf((u.skills || []).join(",")))}"></label><label class="field">Interests<input name="interests" value="${esc(tagsOf((u.interests || []).join(",")))}"></label><label class="field">Short bio<input name="bio" maxlength="200" value="${esc(u.bio)}"></label>
        <label class="field">Who can message you?<select name="dm"><option value="open" ${u.dm === "open" ? "selected" : ""}>Everyone</option><option value="friends" ${u.dm === "friends" ? "selected" : ""}>Friends only</option><option value="off" ${u.dm === "off" ? "selected" : ""}>No one</option></select></label>
        <small class="muted">To change your ${isSchool() ? "school" : "college"}, edit it in <b>Profile</b> above — your group updates automatically.</small><button class="btn">Save community profile</button></form>
      <hr><h3>Change password</h3><form class="form" data-submit="acctPassword"><label class="field">Current password<input type="password" name="old" required autocomplete="current-password"></label><label class="field">New password (8+ characters)<input type="password" name="new" required minlength="8" maxlength="100" autocomplete="new-password"></label><label class="field">Repeat new password<input type="password" name="again" required minlength="8" maxlength="100" autocomplete="new-password"></label><button class="btn">Change password</button></form>
      <small class="muted">Changing it signs you out on your other devices.</small>
      <div class="row gap wrap"><button class="btn ghost sm" data-act="cExport">⬇ Download my community data</button><button class="btn ghost sm" data-act="acctSignOut">Sign out</button><button class="btn ghost danger sm" data-act="cDeleteMe">Delete community account</button></div>`;
  return `<section class="card"><h3>Community account</h3>${community}${CC.err ? `<p class="warn small" role="alert">${esc(CC.err)}</p>` : ""}</section>
  <section class="card"><h3>Notifications</h3><form class="form" data-submit="autoRem"><label class="check"><input type="checkbox" name="exam" ${S.settings.examReminders ? "checked" : ""}> Exam alerts — 3 days before, the day before and on the morning of each exam</label>
      <label class="check"><input type="checkbox" name="dailyOn" ${S.settings.dailyAt ? "checked" : ""}> Daily study-plan reminder at <input type="time" name="dailyAt" value="${S.settings.dailyAt || "07:30"}" class="inline"></label><button class="btn ghost sm">Save</button></form>
    <p class="small muted">Reminders ring while TEXO is open in a browser tab. Manage all your reminders in <a href="#/reminders">Reminders</a>.</p>
    <hr><h3>Help &amp; feedback</h3><p class="small muted">Found a bug or have an idea? It goes straight to the TEXO feedback box.</p><div class="row gap wrap"><button class="btn" data-act="openFeedback">💬 Send feedback</button></div>
    <hr><h3>Reset</h3><p class="small muted">Erase everything TEXO stored on this device — profile, plan, notes, chats, journal, keys. Download a backup first if you may want it back. Your community account on the server is not touched.</p><button class="btn ghost danger sm" data-act="resetAll">Erase all data on this device</button></section>`;
}
after.settings = (() => { const prev = after.settings; return () => { prev?.(); if (localStorage.getItem(CT) && !CC.user) capi("GET", "me").then(u => { CC.user = u; L().cid = u.username; save(); if (route() === "settings") render(); }).catch(() => { if (route() === "settings") render(); }); }; })();

Object.assign(ACT, {
  acctSignOut: () => cdo(async () => { await capi("POST", "logout", {}).catch(() => {}); localStorage.removeItem(CT); CC.user = null; CC.chan = null; L().cid = ""; save(); toast("Signed out of the Community"); }),
  resetAll: () => {
    if (!confirm("Erase ALL TEXO data on this device? This cannot be undone.")) return;
    if (!confirm("Really erase everything? Profile, plan, notes, chats and the journal will be gone.")) return;
    localStorage.clear(); try { indexedDB.deleteDatabase("texo_files"); } catch { } location.hash = "#/dashboard"; location.reload();
  }
});
const _profileSave = SUBMIT.profile;
SUBMIT.profile = async f => {                    // saving the profile also moves you to the right college group in the Community
  if (S.profile.locked) {                         // after the first save only the semester can change
    const sem = new FormData(f).get("semester");
    if (sem) S.profile.semester = String(sem);
    save(); toast("Semester saved ✓"); render(); return;
  }
  const before = S.profile.college; _profileSave(f); S.profile.locked = true; save();
  if (!localStorage.getItem(CT) || S.profile.college === before) return;
  try {
    if (!CC.user) CC.user = await capi("GET", "me");          // load your community profile first, so the change is never skipped
    const u = CC.user;
    CC.user = await capi("POST", "me", { name: u.name, domain: u.domain, skills: u.skills, interests: u.interests, bio: u.bio, dm: u.dm, college: S.profile.college });
    CC.groups = null; toast("Community college updated ✓");
  } catch (e) {
    toast("Your college was saved on this device, but the Community could not be updated: " + e.message);
  }
  if (route() === "settings") render();
};
Object.assign(SUBMIT, {
  acctCommunity: f => cdo(async () => { const d = Object.fromEntries(new FormData(f)); CC.user = await capi("POST", "me", { ...d, college: CC.user.college }); }, "Community profile saved ✓").then(() => { if (route() === "settings") render(); }),
  acctPassword: f => cdo(async () => {
    const d = Object.fromEntries(new FormData(f)); if (d.new !== d.again) throw new Error("The two new passwords don't match");
    await capi("POST", "password", { old: d.old, new: d.new }); f.reset();
  }, "Password changed ✓").then(() => { if (route() === "settings") render(); })
});

/* ---------- subscription (plans and free trial; payments are not connected yet) ---------- */
function subscriptionCard() {
  const u = CC.user, signed = !!localStorage.getItem(CT);
  if (!signed || !u) return `<section class="card subcard"><h3>Subscription</h3><p class="small muted">Sign in to your TEXO account to see your plan and start your free trial.</p><a class="btn" href="#/community" data-act="cTab" data-v="me">Sign in or create account</a></section>`;
  const p = u.plan || { id: "free", label: "Free" }, days = p.until ? Math.max(0, Math.ceil((p.until * 1000 - Date.now()) / 864e5)) : 0;   // the server sends seconds
  
  const status = p.id === "pro" ? `<span class="pill ok">TEXO Pro</span>` : p.id === "trial" ? `<span class="pill">Free trial · ${days} day${days === 1 ? "" : "s"} left</span>` : `<span class="pill">Free plan</span>`;
  const trialBtn = p.id === "free" && !p.trial_used ? `<button class="btn" data-act="subTrial">Start 14-day free trial</button>` : p.id === "free" ? `<small class="muted">Your free trial has been used on this account.</small>` : "";
  return `<section class="card subcard"><div class="row between wrap"><h3>Subscription</h3>${status}</div>
    <ul class="list small"><li>✓ Free: study planner, notes, syllabus tools, interview practice, community and offline tools</li>
      <li>⭐ <b>TEXO Pro</b> (coming soon): managed AI included, cloud sync across devices, detailed resume and placement reports, unlimited practice tests, and priority support</li></ul>
    <div class="row gap wrap">${trialBtn}<button class="btn ghost" disabled title="Payments are not connected yet">Upgrade to Pro — coming soon</button></div>
    <small class="muted">No payment is taken during the trial. Payments will be added once a payment provider is connected.</small></section>`;
}
const _acctCards = accountCards;
accountCards = function () { return subscriptionCard() + _acctCards(); };
ACT.subTrial = () => cdo(async () => { CC.user = await capi("POST", "me", { start_trial: true }); toast("Your 14-day free trial has started 🎉"); });

/* ---------- plan gates: AI and cloud sync are part of the trial and TEXO Pro ---------- */
function currentPlanId() {
  const p = CC.user?.plan; if (!p || !localStorage.getItem(CT)) return "free";
  if (p.until && p.until * 1000 < Date.now()) return "free";
  return p.id === "pro" || p.id === "trial" ? p.id : "free";
}
const aiAllowed = () => currentPlanId() !== "free";
const AI_LOCK_MSG = "AI features are part of the free trial and TEXO Pro. Start your 14-day free trial in Settings → Subscription (you need a TEXO account).";
// keep the plan up to date when the app opens (a signed-in student)
setTimeout(() => { if (localStorage.getItem(CT) && typeof capi === "function") capi("GET", "me").then(u => { CC.user = u; if (route() === "settings") render(); }).catch(() => { }); }, 0);
setTimeout(() => { if (localStorage.getItem(CT)) fetch("/api/managed/status", { headers: { "X-Community-Token": localStorage.getItem(CT) } }).then(r => r.ok ? r.json() : null).then(m => { CC.managed = m; }).catch(() => { }); }, 0);

/* sync: copies your data to your TEXO account; API keys never leave the device */
function syncCopy() {
  const copy = JSON.parse(JSON.stringify(S));
  for (const id of Object.keys(copy.settings?.providers || {})) copy.settings.providers[id].key = "";
  return copy;
}
async function syncUp() {
  const r = await capi("PUT", "sync", { data: syncCopy() });
  L().syncAt = r.at; save(); toast("Backed up to your TEXO account ✓");
}
async function syncDown() {
  const r = await capi("GET", "sync");
  if (!r.data) return toast("Nothing in your cloud backup yet — back up first.");
  if (!confirm(`Replace the data on this device with your cloud backup from ${new Date(r.at * 1000).toLocaleString()}? API keys stay on this device.`)) return;
  const keys = {}; for (const [id, v] of Object.entries(S.settings?.providers || {})) keys[id] = v.key || "";
  for (const id of Object.keys(r.data.settings?.providers || {})) if (!r.data.settings.providers[id].key) r.data.settings.providers[id].key = keys[id] || "";
  r.data.life = { ...(r.data.life || {}), syncAt: r.at };      // this device now matches that backup
  localStorage.setItem(STORE, JSON.stringify(r.data)); location.hash = "#/dashboard"; location.reload();
}
ACT.syncUp = () => cdo(syncUp);
ACT.syncDown = () => cdo(syncDown);
const _subCard = subscriptionCard;
subscriptionCard = function () {
  let h = _subCard(); const u = CC.user; if (!u || !localStorage.getItem(CT)) return h;
  const can = currentPlanId() !== "free", at = L().syncAt ? new Date(L().syncAt * 1000).toLocaleString() : "never";
  const block = `<div class="subsync"><h4>Your data in the cloud</h4><p class="small">${can ? `Last backup: <b>${esc(at)}</b>. Sync keeps your planner, notes, syllabi, progress and chats safe across devices. API keys are never uploaded.` : "Cloud backup and sync are part of the free trial and TEXO Pro."}</p>
    <div class="row gap wrap">${can ? `<button class="btn sm" data-act="syncUp">☁ Back up now</button><button class="btn ghost sm" data-act="syncDown">⬇ Restore from cloud</button>` : ""}</div></div>`;
  return h.replace(/<\/section>$/, block + "</section>");
};

/* ---------- automatic sync (trial and Pro): back up a few seconds after you change something, never overwrite newer data silently ---------- */
const AUTO = { timer: null, conflict: false, busy: false };
function syncNeedsChoice(serverAt, knownAt) { return !!serverAt && serverAt > (knownAt || 0); }
function scheduleAutoSync() {
  if (!localStorage.getItem(CT) || typeof CC === "undefined" || !CC.user || currentPlanId() === "free" || AUTO.conflict) return;
  clearTimeout(AUTO.timer); AUTO.timer = setTimeout(autoSync, 4000);
}
async function autoSync() {
  if (AUTO.busy || AUTO.conflict) return; AUTO.busy = true;
  try {
    const cloud = await capi("GET", "sync");
    if (syncNeedsChoice(cloud.at, L().syncAt)) { AUTO.conflict = true; if (route() === "settings") render(); return; }
    const up = await capi("PUT", "sync", { data: syncCopy() });
    L().syncAt = up.at; localStorage.setItem(STORE, JSON.stringify(S));       // save directly: saving again would schedule another sync
  } catch (e) { /* offline or server down: the next change tries again */ }
  AUTO.busy = false;
}
async function checkCloudOnOpen() {                          // only looks; never uploads or overwrites
  if (!localStorage.getItem(CT) || !CC.user || currentPlanId() === "free") return;
  try { const cloud = await capi("GET", "sync"); if (syncNeedsChoice(cloud.at, L().syncAt)) { AUTO.conflict = true; if (route() === "settings") render(); } } catch { }
}
setTimeout(checkCloudOnOpen, 2500);
ACT.keepThisDevice = () => cdo(async () => { const cloud = await capi("GET", "sync"); L().syncAt = cloud.at; AUTO.conflict = false; await syncUp(); toast("This device's data is now your cloud backup ✓"); });
ACT.useCloud = () => { AUTO.conflict = false; syncDown(); };
const _subCard2 = subscriptionCard;
subscriptionCard = function () {
  let h = _subCard2();
  if (AUTO.conflict) h = h.replace(/<\/section>$/, `<div class="subsync warnbox"><h4>Choose which copy to keep</h4><p class="small">Your TEXO account has a newer backup from another device. Automatic backup is paused on this device until you choose.</p>
    <div class="row gap wrap"><button class="btn sm" data-act="useCloud">⬇ Use the cloud copy</button><button class="btn ghost sm" data-act="keepThisDevice">⬆ Keep this device's copy</button></div></div></section>`);
  return h;
};

/* ---------- teacher access: students can ask; a moderator approves; teachers see what they can and can't access ---------- */
function teacherCard() {
  const u = CC.user, signed = !!localStorage.getItem(CT);
  if (!signed || !u) return "";
  const role = u.role === "teacher" ? "teacher" : u.teacher_request ? "pending" : "student";
  const status = role === "teacher" ? `<span class="pill ok">Teacher account</span>` : role === "pending" ? `<span class="pill">Waiting for approval</span>` : `<span class="pill">Student</span>`;
  const action = role === "student" ? `<button class="btn ghost sm" data-act="teacherAsk">I'm a teacher — request access</button>`
    : role === "pending" ? `<button class="btn ghost sm" data-act="teacherCancel">Cancel request</button>` : "";
  return `<section class="card teachercard"><div class="row between wrap"><h3>Teacher access</h3>${status}</div>
    <p class="small muted">Teachers create classes with a join code, share notes and assignments, and see the progress that students choose to share.</p>
    <p class="small"><b>Teachers can:</b> create and delete their own classes · add notes and assignments to them · see tasks done, streak, life score and focus hours of students who turn sharing on · remove their own notes.</p>
    <p class="small"><b>Teachers cannot:</b> see journal entries, chats, notes or messages, see students who haven't joined the class, or see anything a student hasn't chosen to share.</p>
    ${action}<small class="muted">Access is approved by the TEXO administrator before it takes effect.</small></section>`;
}
const _acctCards2 = accountCards;
accountCards = function () { return teacherCard() + _acctCards2(); };
ACT.teacherAsk = () => cdo(async () => { CC.user = await capi("POST", "me", { request_teacher: true }); toast("Request sent — you'll see the change once it's approved"); });
ACT.teacherCancel = () => cdo(async () => { CC.user = await capi("POST", "me", { request_teacher: false }); toast("Request cancelled"); });


/* ---------- Settings → Account: create an account or sign in right here (the subscription card is removed) ---------- */
subscriptionCard = function () {
  const u = CC.user, signed = !!localStorage.getItem(CT);
  if (!signed || !u) return `<section class="card accountcard"><h3>Account</h3><p class="small muted">Create a free TEXO account to use classes, the community and cloud backup. You will need an email address and a phone number to verify it.</p>${authPanel()}</section>`;
  const can = currentPlanId() !== "free", at = L().syncAt ? new Date(L().syncAt * 1000).toLocaleString() : "never";
  const sync = can ? `<div class="subsync"><h4>Cloud backup</h4><p class="small">Last backup: <b>${esc(at)}</b>. API keys are never uploaded.</p><div class="row gap wrap"><button class="btn sm" data-act="syncUp">☁ Back up now</button><button class="btn ghost sm" data-act="syncDown">⬇ Restore from cloud</button></div></div>` : "";
  const conflict = AUTO.conflict ? `<div class="subsync warnbox"><h4>Choose which copy to keep</h4><p class="small">Your account has a newer backup from another device. Automatic backup is paused on this device until you choose.</p><div class="row gap wrap"><button class="btn sm" data-act="useCloud">⬇ Use the cloud copy</button><button class="btn ghost sm" data-act="keepThisDevice">⬆ Keep this device's copy</button></div></div>` : "";
  return `<section class="card accountcard"><div class="row between wrap"><h3>Account</h3><span class="pill ok">Signed in</span></div>
    <p class="small">You're signed in as <b>@${esc(u.username)}</b>${u.college ? ` · ${esc(u.college)}` : ""}.</p>
    <div class="row gap wrap"><button class="btn ghost sm" data-act="acctSignOut">Sign out</button></div>${sync}${conflict}</section>`;
};


/* ---------- profile lock: after Save, everything except the semester is read-only ---------- */
const _settingsLocked = PAGES.settings;
PAGES.settings = () => {
  const h = _settingsLocked();
  if (!S.profile.locked) return h;
  return h.replace(/(<form class="form" data-submit="profile">)([\s\S]*?)(<\/form>)/, (m, a, body, c) => {
    const locked = body
      .replace(/<(input|select|textarea)\b(?![^>]*name="semester")(?![^>]*type="hidden")([^>]*)>/g, (t) => t.replace(/>$/, " disabled>"))
      .replace(/<button type="button"([^>]*)>/g, (t, attrs) => `<button type="button"${attrs} disabled>`);
    return a + `<p class="small muted">Your profile is locked after saving. You can still change your semester.</p>` + locked + c;
  });
};
