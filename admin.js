/* TEXO – moderator screen (#/admin). Needs the admin key you start the server with (TEXO_ADMIN_KEY).
 * The key is kept only for this browser tab (sessionStorage) and is sent only to this TEXO server. */

const AK = "texo_admin_key";
const AD = { data: null, err: "", busy: false };
const isHostDevice = () => ["localhost", "127.0.0.1", "[::1]", "::1"].includes(location.hostname);      // the computer that runs the TEXO server
async function adminApi(method, path, body) {
  const r = await fetch("/api/c/admin/" + path, { method, headers: { "X-Admin-Key": sessionStorage.getItem(AK) || "", ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }).catch(() => { throw new Error("Can't reach the TEXO server."); });
  const d = await r.json().catch(() => ({}));
  if (r.status === 403) { sessionStorage.removeItem(AK); AD.data = null; throw new Error(d.error || "Wrong admin key"); }
  if (!r.ok) throw new Error(d.error || "Something went wrong");
  return d;
}
async function adminLoad() { AD.busy = true; AD.err = ""; try { AD.data = await adminApi("GET", "overview"); } catch (e) { AD.err = e.message; } AD.busy = false; if (route() === "admin") render(); }
PAGES.admin = () => {
  if (!isHostDevice()) return head("Moderator", "Not available here", "") + `<section class="card narrowcard"><p>Moderator tools can only be opened on the computer that runs the TEXO server.</p><a class="btn ghost sm" href="#/settings">← Settings</a></section>`;
  const d = AD.data, has = !!sessionStorage.getItem(AK);
  if (!has || !d) return head("Moderator", "Admin", "") + `<section class="card narrowcard"><h3>Enter the admin key</h3><p class="muted small">It's the value of <code>TEXO_ADMIN_KEY</code> you started the server with. It stays in this tab only and is forgotten when you close it.</p>
    <form data-submit="adminKey" class="stack"><label class="field">Admin key<input type="password" name="key" required autocomplete="off"></label><button class="btn">Open moderator tools</button></form>${AD.busy ? "<p class='muted'>Loading…</p>" : ""}${AD.err ? `<p class="warn" role="alert">${esc(AD.err)}</p>` : ""}<a class="btn ghost sm" href="#/settings">← Settings</a></section>`;
  return head("Moderator", "Admin", `<div class="row gap"><button class="btn ghost sm" data-act="adminRefresh">↻ Refresh</button><button class="btn ghost sm" data-act="adminLock">Lock</button></div>`)
  + `<div class="stats" style="grid-template-columns:repeat(4,1fr)">${Object.entries(d.counts).map(([k, v]) => `<div><b>${v}</b><small>${esc(k)}</small></div>`).join("")}</div>${AD.err ? `<p class="warn" role="alert">${esc(AD.err)}</p>` : ""}
  <section class="card"><h3>Reported or hidden posts (${d.posts.length})</h3>${d.posts.map(p => `<div class="slot"><span class="small"><b>${esc(p.title)}</b> · @${esc(p.by)} · ${p.reports} report${p.reports === 1 ? "" : "s"} ${p.hidden ? `<span class="pill warn">hidden</span>` : ""}<br><span class="muted">${esc(p.body)}</span></span>
      <span class="row gap"><button class="btn ghost sm" data-act="adminDo" data-m="POST" data-p="post/${esc(p.id)}/unhide">Restore</button><button class="btn ghost danger sm" data-act="adminDo" data-m="DELETE" data-p="post/${esc(p.id)}/delete" data-c="Delete this post permanently?">Delete</button></span></div>`).join("") || "<p class='muted'>Nothing reported 🎉</p>"}</section>
  <section class="card"><h3>Reported public-room messages (${d.room.length})</h3>${d.room.map(m => `<div class="slot"><span class="small">@${esc(m.by)} · ${m.reports} report${m.reports === 1 ? "" : "s"}<br>${esc(m.body)}</span><span class="row gap"><button class="btn ghost sm" data-act="adminDo" data-m="POST" data-p="room/${m.n}/unhide">Restore</button><button class="btn ghost danger sm" data-act="adminDo" data-m="DELETE" data-p="room/${m.n}/delete" data-c="Delete this message?">Delete</button></span></div>`).join("") || "<p class='muted'>None.</p>"}</section>
  <section class="card"><h3>Teacher requests (${d.users.filter(u => u.teacher_request).length})</h3>${d.users.filter(u => u.teacher_request).map(u => `<div class="slot"><span class="small"><b>${esc(u.name)}</b> @${esc(u.username)} · ${esc(u.college || "no college")} · joined ${esc(u.joined)}</span>
      <span class="row gap"><button class="btn sm" data-act="adminTeacher" data-u="${esc(u.username)}" data-on="1">Approve</button><button class="btn ghost sm" data-act="adminTeacher" data-u="${esc(u.username)}" data-on="0">Decline</button></span></div>`).join("") || "<p class='muted'>No requests waiting.</p>"}</section>
  <section class="card"><h3>Teachers (${d.users.filter(u => u.teacher).length})</h3>${d.users.filter(u => u.teacher).map(u => `<div class="slot"><span class="small"><b>${esc(u.name)}</b> @${esc(u.username)}</span><button class="btn ghost danger sm" data-act="adminTeacher" data-u="${esc(u.username)}" data-on="0">Remove teacher access</button></div>`).join("") || "<p class='muted'>No teachers yet.</p>"}</section>
  <section class="card"><h3>Students (${d.users.length})</h3>${d.users.map(u => `<div class="slot"><span class="small"><b>${esc(u.name)}</b> @${esc(u.username)} · ${esc(u.college || "no college")} · ${u.posts} post${u.posts === 1 ? "" : "s"} · joined ${esc(u.joined)} ${u.banned ? `<span class="pill warn">banned</span>` : ""}</span>
      <button class="btn ghost sm" data-act="adminBan" data-u="${esc(u.username)}" data-banned="${u.banned ? 1 : ""}">${u.banned ? "Unban" : "Ban"}</button></div>`).join("") || "<p class='muted'>No students yet.</p>"}</section>`;
};
after.admin = () => { if (isHostDevice() && sessionStorage.getItem(AK) && !AD.data && !AD.busy) adminLoad(); };
Object.assign(ACT, {
  adminRefresh: () => adminLoad(), adminLock: () => { sessionStorage.removeItem(AK); AD.data = null; render(); },
  adminDo: async el => { if (el.dataset.c && !confirm(el.dataset.c)) return; try { await adminApi(el.dataset.m, el.dataset.p, el.dataset.m === "POST" ? {} : undefined); toast("Done ✓"); await adminLoad(); } catch (e) { AD.err = e.message; render(); } },
  adminTeacher: async el => { const on = el.dataset.on === "1"; if (!on && !confirm("Remove teacher access? Their classes stay, but they can no longer create or change them.")) return; try { await adminApi("POST", "teacher/" + encodeURIComponent(el.dataset.u), { on }); toast(on ? "Teacher access approved ✓" : "Request declined / access removed"); await adminLoad(); } catch (e) { AD.err = e.message; render(); } },
  adminBan: async el => { if (!el.dataset.banned && !confirm("Ban @" + el.dataset.u + "? They are signed out and can't log in.")) return; try { await adminApi("POST", "ban/" + encodeURIComponent(el.dataset.u), {}); toast("Done ✓"); await adminLoad(); } catch (e) { AD.err = e.message; render(); } }
});
SUBMIT.adminKey = f => { sessionStorage.setItem(AK, String(new FormData(f).get("key") || "").trim()); AD.data = null; adminLoad(); };

const _settingsAdmin = PAGES.settings;
PAGES.settings = () => !isHostDevice() ? _settingsAdmin() : _settingsAdmin().replace(/<\/div>\s*$/, `<section class="card"><h3>Moderator</h3><p class="small muted">For whoever runs this TEXO server: review reported posts and messages, restore or delete them, and ban abusive accounts. Needs the admin key.</p><a class="btn ghost" href="#/admin">Open moderator tools</a></section></div>`);
