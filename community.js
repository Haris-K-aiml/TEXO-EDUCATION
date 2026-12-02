/* TEXO – student community: feed, public room, college & study groups with chat, friends (add by ID) and private messages.
 * Talks to the TEXO server (/api/c/...). Needs `python server.py` running; the rest of TEXO works without it. */
ICONS.community = '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 6 1.5 6 5.5"/>';
NAV.splice(NAV.findIndex(n => n[0] === "reminders"), 0, ["community", "Community", "community"]);
NAV_SHORT.community = "Community";

const CT = "texo_c_token";
const CC = { tab: "feed", cat: "", kind: "", q: "", posts: null, groups: null, people: null, friends: { friends: [], incoming: [], outgoing: [] }, convos: [], chan: null, msgs: [], lastN: 0, chatOpen: false,
  open: null, user: null, err: "", compose: false, authMode: "login", booted: false, group: "", saved: false, sending: false };
const CATS = { tech: "Programming & Technology", ai: "AI & Machine Learning", projects: "College Projects", hack: "Hackathons & Competitions", jobs: "Internships & Jobs", acad: "Academic Discussions", general: "General Student Discussions" };
const KINDS = { post: "Post", question: "Question", project: "Project idea", team: "Looking for teammates", resource: "Learning resource" };

async function capi(method, path, body) {
  const headers = { "X-Community-Token": localStorage.getItem(CT) || "" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  let r; try { r = await fetch("/api/c/" + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }); } catch { throw new Error("Can't reach the TEXO server. Start it with: python server.py"); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && localStorage.getItem(CT) && path !== "login") { localStorage.removeItem(CT); CC.user = null; }
  if (!r.ok) throw new Error(d.error || "Something went wrong");
  return d;
}
const cdo = async (fn, okMsg) => { CC.err = ""; try { await fn(); if (okMsg) toast(okMsg); } catch (e) { CC.err = e.message; } if (route() === "community") render(); };
const ago = t => { const s = Math.max(1, Math.floor(Date.now() / 1000 - t)); return s < 3600 ? Math.ceil(s / 60) + " min ago" : s < 86400 ? Math.floor(s / 3600) + " h ago" : Math.floor(s / 86400) + " d ago"; };
const hhmm = t => new Date(t * 1000).toTimeString().slice(0, 5);
const tagsOf = v => String(v || "").split(",").map(x => x.trim()).filter(Boolean).join(", ");
const initial = n => esc((String(n || "?").trim()[0] || "?").toUpperCase());
const isFriend = u => CC.friends.friends.some(f => f.username === u);

async function cLoad(what = CC.tab) {
  if (!localStorage.getItem(CT)) CC.user = null; else if (!CC.user) CC.user = await capi("GET", "me");
  if (what === "feed") { const p = new URLSearchParams(); if (CC.cat) p.set("cat", CC.cat); if (CC.kind) p.set("kind", CC.kind); if (CC.q) p.set("q", CC.q); if (CC.group) p.set("group", CC.group); if (CC.saved) p.set("saved", "1"); CC.posts = await capi("GET", "posts?" + p); }
  if (what === "groups" || what === "chat") CC.groups = await capi("GET", "groups");
  if (what === "people") { CC.people = await capi("GET", "people?q=" + encodeURIComponent(CC.q)); if (CC.user) CC.friends = await capi("GET", "friends"); }
  if (what === "chat" && CC.user) { CC.friends = await capi("GET", "friends"); CC.convos = await capi("GET", "dm"); if (!CC.chan) CC.chan = { k: "room", title: "Public room" }; await cFetch(true); }
  if (CC.user) { const l = L(); l.cid = CC.user.username; l.comm = { helpful: clampN(CC.user.stats?.helpful, 0, 1e6), posts: clampN(CC.user.stats?.posts, 0, 1e6) }; save(); }
}
function cRefresh() { cdo(() => cLoad(), ""); }
after.community = () => { if (!CC.booted) { CC.booted = true; cRefresh(); } else if (CC.tab === "chat") cScroll(true); };

/* ---------- chat channels ---------- */
const chanPath = c => c.k === "room" ? "room" : c.k === "group" ? `groups/${c.id}/chat` : `dm/${c.u}`;
async function cFetch(full) {
  const c = CC.chan; if (!c) return false;
  const after = full ? 0 : CC.lastN;
  if (c.k === "dm") { const m = (await capi("GET", chanPath(c))).map(x => ({ n: x.time + x.body.length, by: x.from, name: x.from, body: x.body, time: x.time })); if (CC.chan !== c) return false; const changed = JSON.stringify(m) !== JSON.stringify(CC.msgs); CC.msgs = m; return changed; }
  const list = await capi("GET", `${chanPath(c)}?after=${after}`);
  if (CC.chan !== c) return false;                                  // the student switched chats while this was loading
  if (full) { CC.msgs = list; CC.lastN = list.length ? list[list.length - 1].n : 0; return true; }
  if (!list.length) return false; CC.msgs = [...CC.msgs, ...list].slice(-200); CC.lastN = list[list.length - 1].n; return true;
}
function msgsHtml() {
  const me = CC.user?.username;
  return CC.msgs.map(m => `<div class="msg ${m.by === me ? "me" : ""}">${m.by === me ? "" : `<span class="av sm">${initial(m.name)}</span>`}<div class="bub"><small class="who">${m.by === me ? "You" : esc(m.name)}${m.by !== me && CC.chan?.k !== "dm" ? ` <span class="muted">@${esc(m.by)}</span>` : ""} · ${hhmm(m.time)}</small><span>${esc(m.body)}</span>${CC.chan?.k === "room" && m.by !== me ? `<button class="mrep" data-act="cRepMsg" data-n="${m.n}" aria-label="Report message" title="Report">⚑</button>` : ""}</div></div>`).join("") || `<p class="muted center">No messages yet — say hello 👋</p>`;
}
function cScroll(force) { const b = document.getElementById("chatMsgs"); if (b && (force || b.scrollHeight - b.scrollTop - b.clientHeight < 120)) b.scrollTop = b.scrollHeight; }
setInterval(async () => {                          // live-ish chat: check for new messages every few seconds while the chat is open
  if (document.hidden || route() !== "community" || CC.tab !== "chat" || !CC.user || !CC.chan || CC.sending) return;
  try { if (await cFetch(false)) { const b = document.getElementById("chatMsgs"); if (b) { const near = b.scrollHeight - b.scrollTop - b.clientHeight < 120; b.innerHTML = msgsHtml(); if (near) b.scrollTop = b.scrollHeight; } } } catch { }
}, 4000);

/* ---------- pieces ---------- */
const chips = (list, cur, act) => `<div class="chips wrapchips">${[["", "All"], ...Object.entries(list)].map(([k, v]) => `<button class="chip ${cur === k ? "on" : ""}" data-act="${act}" data-v="${k}">${esc(v)}</button>`).join("")}</div>`;
const tagPills = a => (a || []).map(t => `<span class="pill">${esc(t)}</span>`).join(" ");
const maskEmail = e => String(e || "").replace(/^(.).*(@.*)$/, "$1•••$2");
const maskPhone = p => "•••• " + String(p || "").slice(-4);
function authPanel() {
  if (CC.pending) return `<section class="card authcard"><h3>Check your email</h3>
    <p class="small muted">We sent a 6-digit verification code to <b>${esc(maskEmail(CC.pending.email))}</b>. It expires in 10 minutes. Check your Spam folder if you don't see it.</p>
    <form data-submit="cVerify" class="stack"><label class="field">Email verification code<input name="email_code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code"></label>
      ${CC.err ? `<p class="warn" role="alert">${esc(CC.err)}</p>` : ""}
      <div class="row gap wrap"><button class="btn">Verify and create account</button><button type="button" class="btn ghost" data-act="cResend">Resend code</button><button type="button" class="btn ghost" data-act="cAuthBack">Start again</button></div></form></section>`;
  const reg = CC.authMode === "register", p = S.profile;
  return `<section class="card authcard"><div class="authhead"><span class="av big">${reg ? "✨" : "👋"}</span><div><h3>${reg ? "Create your TEXO account" : "Welcome back"}</h3><p class="muted small">${reg ? "Verify your email with a one-time code to create your account." : "Sign in with your ID and password."}</p></div></div>
    <form data-submit="cAuth" class="stack"><label class="field">Your ID (username)<input name="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]+" autocomplete="username" placeholder="letters, numbers, _"></label>
      <label class="field">Password<input type="password" name="password" required minlength="8" maxlength="100" autocomplete="${reg ? "new-password" : "current-password"}" placeholder="at least 8 characters"></label>
      ${reg ? `<label class="field">Display name<input name="name" maxlength="40" value="${esc(p.name)}"></label>
        <label class="field">Email<input type="email" name="email" required maxlength="120" autocomplete="email" placeholder="you@example.com"></label>
        <label class="field">Phone (optional)<input type="tel" name="phone" maxlength="16" autocomplete="tel" placeholder="+91 98765 43210"></label>
        <label class="field">Date of birth <small class="muted">— used only to check whether a parent's agreement is needed</small><input type="date" name="dob" required></label>
        <label class="field">${isSchool() ? "School" : "College"} <small class="muted">— you'll join your ${isSchool() ? "school" : "college"} group automatically</small><input name="college" list="collegeList" maxlength="80" value="${esc(p.college)}" placeholder="${isSchool() ? "e.g. Government Higher Secondary School, Salem" : "Start typing, e.g. Anna University"}" autocomplete="off"></label>
        <label class="field">Course / domain<input name="domain" maxlength="60" placeholder="e.g. Computer Science, Class 11 PCM"></label><label class="field">Skills (comma separated)<input name="skills" placeholder="python, web, maths"></label><label class="field">Interests<input name="interests" placeholder="ai, hackathons, robotics"></label>
        <label class="field">Who can message you?<select name="dm"><option value="open">Everyone</option><option value="friends">Friends only</option><option value="off">No one</option></select></label>` : ""}
      ${CC.err ? `<p class="warn" role="alert">${esc(CC.err)}</p>` : ""}
      <div class="row gap"><button class="btn">${reg ? "Send codes" : "Sign in"}</button><button type="button" class="btn ghost" data-act="cAuthMode">${reg ? "I have an account" : "Create an account"}</button></div></form></section>`;
}
const postCard = (p, full) => `<article class="card post"><div class="posthead"><span class="av">${initial(p.name)}</span><div><b><a href="#/community" data-act="cWho" data-u="${esc(p.by)}">${esc(p.name)}</a></b> <span class="muted small">@${esc(p.by)} · ${ago(p.time)}</span><div class="small muted">${esc(KINDS[p.kind] || p.kind)} · ${esc(CATS[p.cat] || p.cat)}</div></div></div>
  <h3><a href="#/community" data-act="cOpen" data-id="${p.id}">${esc(p.title)}</a></h3><p class="${full ? "" : "clamp"}">${esc(p.body).replace(/\n/g, "<br>")}</p>${tagPills(p.tags)}
  <div class="row gap wrap"><button class="btn ghost sm ${p.liked ? "on" : ""}" data-act="cLike" data-id="${p.id}" aria-pressed="${p.liked}">👍 ${p.likes}</button><button class="btn ghost sm" data-act="cOpen" data-id="${p.id}">💬 ${p.commentCount}</button>
  <button class="btn ghost sm ${p.saved ? "on" : ""}" data-act="cSave" data-id="${p.id}" aria-pressed="${p.saved}">🔖 ${p.saved ? "Saved" : "Save"}</button><button class="btn ghost sm" data-act="cReport" data-id="${p.id}">⚑ Report</button>${CC.user?.username === p.by ? `<button class="btn ghost sm" data-act="cDelPost" data-id="${p.id}">🗑 Delete</button>` : ""}</div></article>`;

function feedTab() {
  const u = CC.user;
  if (CC.open) { const p = CC.open; return `<button class="btn ghost sm" data-act="cBack">← Back to feed</button>${postCard(p, true)}
    <section class="card"><h3>${p.commentCount} answer${p.commentCount === 1 ? "" : "s"} &amp; comments</h3>${(p.comments || []).map(c => `<div class="cmt"><div class="posthead"><span class="av sm">${initial(c.name)}</span><span class="small"><b>${esc(c.name)}</b> <span class="muted">· ${ago(c.time)}</span></span></div><p>${esc(c.body).replace(/\n/g, "<br>")}</p>${u && u.username !== c.by ? `<button class="btn ghost sm ${c.liked ? "on" : ""}" data-act="cCLike" data-id="${p.id}" data-c="${c.id}">👍 Helpful ${c.likes}</button>` : `<small class="muted">👍 ${c.likes}</small>`}</div>`).join("") || "<p class='muted'>No comments yet — be the first to help.</p>"}
      ${u ? `<form data-submit="cComment" class="stack" data-id="${p.id}"><textarea name="body" rows="3" maxlength="2000" required placeholder="Write a helpful answer…"></textarea><button class="btn sm">Post comment</button></form>` : `<p><a href="#/community" data-act="cTab" data-v="me">Sign in</a> to comment.</p>`}${CC.err ? `<p class="warn" role="alert">${esc(CC.err)}</p>` : ""}</section>`; }
  return `<div class="toolbar2"><input type="search" class="tsearch" placeholder="Search posts…" value="${esc(CC.q)}" data-input="cSearch" aria-label="Search posts"><button class="btn" data-act="cCompose">+ New post</button></div>
    <div class="row gap wrap"><label class="chk"><input type="checkbox" data-change="cSavedOnly" ${CC.saved ? "checked" : ""}> Saved only</label></div>
    ${CC.group ? `<p class="callout">Showing one group's posts. <a href="#/community" data-act="cGroupClear">Show everything</a></p>` : ""}${chips(CATS, CC.cat, "cCat")}${chips(KINDS, CC.kind, "cKind")}
    ${CC.compose ? composeForm() : ""}${CC.err ? `<p class="warn" role="alert">${esc(CC.err)}</p>` : ""}
    ${CC.posts === null ? "<p class='muted'>Loading…</p>" : CC.posts.length ? CC.posts.map(p => postCard(p)).join("") : "<div class='card muted center'>No posts here yet. Start the conversation — ask a question or share what you're building.</div>"}`;
}
function chatTab() {
  const c = CC.chan, groups = (CC.groups || []).filter(g => g.mine), college = groups.find(g => g.type === "college"), study = groups.filter(g => g.type !== "college");
  const unread = new Set((CC.convos || []).filter(x => x.unread).map(x => x.with)), item = (ch, label, sub, on) => `<button class="chan ${on ? "on" : ""}" data-act="cChan" data-k="${ch.k}" data-id="${esc(ch.id || "")}" data-u="${esc(ch.u || "")}" data-t="${esc(ch.title)}"><span class="av sm">${ch.k === "room" ? "🌐" : ch.k === "group" ? (ch.college ? "🎓" : "👥") : initial(label)}</span><span class="chtxt"><b>${esc(label)}</b>${sub ? `<small class="muted">${esc(sub)}</small>` : ""}</span>${ch.k === "dm" && unread.has(ch.u) ? `<span class="dot"></span>` : ""}</button>`;
  const side = `<aside class="chatside ${CC.chatOpen ? "hide-m" : ""}">
    <form data-submit="cAddFriend" class="row gap addid"><input name="id" required maxlength="20" placeholder="Add a friend by ID" aria-label="Friend's ID" autocomplete="off"><button class="btn sm">Add</button></form>
    ${CC.friends.incoming.length ? `<div class="chgroup"><h4>Friend requests</h4>${CC.friends.incoming.map(f => `<div class="req"><span class="av sm">${initial(f.name)}</span><span class="chtxt"><b>${esc(f.name)}</b><small class="muted">@${esc(f.username)}</small></span><button class="btn sm" data-act="cFriend" data-u="${esc(f.username)}" data-do="accept" aria-label="Accept">✓</button><button class="btn ghost sm" data-act="cFriend" data-u="${esc(f.username)}" data-do="decline" aria-label="Decline">✕</button></div>`).join("")}</div>` : ""}
    <div class="chgroup"><h4>Rooms</h4>${item({ k: "room", title: "Public room" }, "Public room", "Everyone on this server", c?.k === "room")}${college ? item({ k: "group", id: college.id, title: college.name, college: true }, college.name, `Your ${isSchool() ? "school" : "college"} · ${college.members} students`, c?.k === "group" && c.id === college.id) : `<p class="small muted">Add your ${isSchool() ? "school" : "college"} in the Me tab to join its group.</p>`}</div>
    <div class="chgroup"><h4>My groups</h4>${study.map(g => item({ k: "group", id: g.id, title: g.name }, g.name, g.members + " members", c?.k === "group" && c.id === g.id)).join("") || `<p class="small muted">None yet — <a href="#/community" data-act="cTab" data-v="groups">find or create one</a>.</p>`}</div>
    <div class="chgroup"><h4>Friends</h4>${CC.friends.friends.map(f => item({ k: "dm", u: f.username, title: f.name }, f.name, "@" + f.username, c?.k === "dm" && c.u === f.username)).join("") || `<p class="small muted">Add friends by their ID to message them.</p>`}
      ${CC.friends.outgoing.length ? `<p class="small muted">Waiting for: ${CC.friends.outgoing.map(f => "@" + esc(f.username)).join(", ")}</p>` : ""}</div>
    ${(CC.convos || []).filter(x => !isFriend(x.with)).length ? `<div class="chgroup"><h4>Other messages</h4>${CC.convos.filter(x => !isFriend(x.with)).map(x => item({ k: "dm", u: x.with, title: x.name }, x.name, x.last, c?.k === "dm" && c.u === x.with)).join("")}</div>` : ""}</aside>`;
  const main = `<section class="chatmain ${CC.chatOpen ? "" : "hide-m"}">${c ? `<header class="chathead"><button class="icon-btn back-m" data-act="cChatBack" aria-label="Back to chats">←</button><span class="av sm">${c.k === "room" ? "🌐" : c.k === "group" ? (c.college ? "🎓" : "👥") : initial(c.title)}</span><b class="grow">${esc(c.title)}</b>${c.k === "dm" ? `<button class="btn ghost sm" data-act="cBlock" data-u="${esc(c.u)}">Block</button>` : ""}</header>
      <div id="chatMsgs" class="chatmsgs" aria-live="polite">${msgsHtml()}</div>
      <form data-submit="cSend" class="chatform"><input name="body" maxlength="${c.k === "dm" ? 1000 : 500}" required placeholder="Message ${esc(c.title)}…" autocomplete="off" aria-label="Message"><button class="btn">Send</button></form>${CC.err ? `<p class="warn small" role="alert">${esc(CC.err)}</p>` : ""}` : `<p class="muted center pad">Choose a chat.</p>`}</section>`;
  return `<div class="chatapp">${side}${main}</div>`;
}
function groupsTab() {
  const u = CC.user, list = CC.groups || [];
  return `${u ? `<form data-submit="cGroup" class="card stack"><h3>Start a study group</h3><div class="row gap wrap"><label class="field">Name<input name="name" required minlength="3" maxlength="50" placeholder="e.g. DSA in 60 days"></label><label class="field">Category<select name="cat">${Object.entries(CATS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select></label></div><label class="field">What's it about?<input name="desc" maxlength="200"></label><button class="btn sm">Create group</button></form>` : `<p class="callout"><a href="#/community" data-act="cTab" data-v="me">Sign in</a> to join or create groups.</p>`}
    ${CC.err ? `<p class="warn" role="alert">${esc(CC.err)}</p>` : ""}<div class="grid g2">${list.map(g => `<div class="card grp"><div class="posthead"><span class="av">${g.type === "college" ? "🎓" : "👥"}</span><div><h3>${esc(g.name)}</h3><p class="muted small">${g.type === "college" ? "College / school group · " : esc(CATS[g.cat] || g.cat) + " · "}${g.members} member${g.members === 1 ? "" : "s"}</p></div></div><p class="small">${esc(g.desc)}</p>
      <div class="row gap wrap">${g.mine ? `<button class="btn sm" data-act="cOpenGroupChat" data-id="${g.id}" data-t="${esc(g.name)}" data-c="${g.type === "college" ? 1 : ""}">💬 Open chat</button>` : u && g.type !== "college" ? `<button class="btn sm" data-act="cJoin" data-id="${g.id}" data-do="join">Join</button>` : ""}<button class="btn ghost sm" data-act="cGroupOpen" data-id="${g.id}">Posts</button>${g.mine && g.type !== "college" ? `<button class="btn ghost sm" data-act="cJoin" data-id="${g.id}" data-do="leave">Leave</button>` : ""}</div></div>`).join("") || (CC.groups ? "<div class='card muted center'>No groups yet — create the first one.</div>" : "<p class='muted'>Loading…</p>")}</div>`;
}
function peopleTab() {
  const u = CC.user;
  return `<input type="search" class="tsearch" placeholder="Find students by ID, name, skill, college or course…" value="${esc(CC.q)}" data-input="cPeople" aria-label="Search students">${CC.err ? `<p class="warn" role="alert">${esc(CC.err)}</p>` : ""}
    <div class="grid g2">${(CC.people || []).map(x => { const fr = isFriend(x.username), pend = CC.friends.outgoing.some(f => f.username === x.username), inc = CC.friends.incoming.some(f => f.username === x.username);
      return `<div class="card"><div class="posthead"><span class="av">${initial(x.name)}</span><div><h3>${esc(x.name)} <small class="muted">@${esc(x.username)}</small></h3><p class="muted small">${esc(x.college || x.domain)}</p></div></div><p class="small">${esc(x.bio)}</p><div>${tagPills(x.skills)} ${tagPills(x.interests)}</div>
      ${u && u.username !== x.username ? `<div class="row gap wrap">${fr ? `<span class="pill ok">Friends</span>` : inc ? `<button class="btn sm" data-act="cFriend" data-u="${esc(x.username)}" data-do="accept">Accept request</button>` : pend ? `<span class="pill">Request sent</span>` : `<button class="btn sm" data-act="cFriendAdd" data-u="${esc(x.username)}">➕ Add friend</button>`}${x.dm === "open" || (x.dm === "friends" && fr) ? `<button class="btn ghost sm" data-act="cDm" data-u="${esc(x.username)}" data-t="${esc(x.name)}">✉ Message</button>` : ""}</div>` : ""}</div>`; }).join("") || (CC.people ? "<div class='card muted center'>No students match.</div>" : "<p class='muted'>Loading…</p>")}</div>`;
}
function meTab() {
  const u = CC.user, s = u.stats || {};
  return `<section class="card"><div class="posthead"><span class="av big">${initial(u.name)}</span><div><h3>${esc(u.name)}</h3><p class="muted small">Your ID: <b>@${esc(u.username)}</b> <button class="btn ghost sm" data-act="cCopyId">Copy</button> — share it so friends can add you.</p><p class="muted small">${esc(u.college || "No college added yet")}${u.domain ? " · " + esc(u.domain) : ""}</p></div></div>
    ${u.bio ? `<p>${esc(u.bio)}</p>` : ""}<div>${tagPills(u.skills)} ${tagPills(u.interests)}</div>
    <div class="stats"><div><b>${s.posts || 0}</b><small>posts</small></div><div><b>${s.helpful || 0}</b><small>helpful answers</small></div><div><b>${(u.friends || []).length}</b><small>friends</small></div></div>
    <p class="small muted">Messages: ${u.dm === "off" ? "nobody can message you" : u.dm === "friends" ? "friends only" : "everyone can message you"}.${(u.blocked || []).length ? ` Blocked: ${u.blocked.map(esc).join(", ")}.` : ""}</p>
    <a class="btn" href="#/settings">⚙ Change in Settings</a>${CC.err ? `<p class="warn" role="alert">${esc(CC.err)}</p>` : ""}</section>`;
}
function composeForm() {
  return `<form data-submit="cPost" class="card stack"><h3>New post</h3><div class="row gap wrap"><label class="field">Category<select name="cat">${Object.entries(CATS).map(([k, v]) => `<option value="${k}" ${CC.cat === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>
    <label class="field">Type<select name="kind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select></label></div>
    <label class="field">Title<input name="title" required minlength="4" maxlength="120"></label><label class="field">Details<textarea name="body" rows="4" required minlength="10" maxlength="4000" placeholder="Be specific and kind. No ads, no fee requests, no personal numbers."></textarea></label>
    <label class="field">Tags (comma separated)<input name="tags" placeholder="python, hackathon"></label><div class="row gap"><button class="btn sm">Post</button><button type="button" class="btn ghost sm" data-act="cCompose">Cancel</button></div></form>`;
}
const C_TABS = [["feed", "🏠 Feed"], ["chat", "💬 Chat"], ["groups", "👥 Groups"], ["people", "🔎 People"], ["me", "🙂 Me"]];
PAGES.community = () => {
  const u = CC.user, t = CC.tab, needAuth = !u && (t === "chat" || t === "me" || t === "people");
  return head("Community", "Learn together", u ? `<span class="chip static"><span class="av sm">${initial(u.name)}</span> @${esc(u.username)}</span>` : "")
    + `<div class="seg wrapseg ctabs" role="tablist">${C_TABS.map(([k, l]) => `<button role="tab" aria-selected="${t === k}" class="${t === k ? "active" : ""}" data-act="cTab" data-v="${k}">${l}</button>`).join("")}</div>
    <p class="small muted ctip">Be kind. Never share OTPs, passwords or ID numbers. Anything 3 students report is hidden. Posts here are written by students — not verified opportunities.</p>
    <div class="cbody">${needAuth ? authPanel() : ({ feed: feedTab, chat: chatTab, groups: groupsTab, people: peopleTab, me: meTab })[t]()}</div>`;
};

const cset = (k, v) => { CC[k] = v; CC.err = ""; };
Object.assign(ACT, {
  cTab: el => { cset("tab", el.dataset.v); CC.open = null; CC.q = ""; CC.compose = false; CC.chatOpen = false; if (CC.tab === "chat") CC.msgs = []; cdo(() => cLoad(CC.tab === "me" ? "" : CC.tab)); render(); },
  cCat: el => { cset("cat", el.dataset.v); cRefresh(); }, cKind: el => { cset("kind", el.dataset.v); cRefresh(); },
  cCompose: () => { if (!CC.user) { CC.tab = "me"; return render(); } CC.compose = !CC.compose; render(); },
  cAuthMode: () => { CC.authMode = CC.authMode === "login" ? "register" : "login"; CC.err = ""; render(); },
  cAuthBack: () => { CC.pending = null; CC.err = ""; render(); },
  cResend: () => cdo(async () => {
    if (!CC.pending) throw new Error("Start registration again.");
    await capi("POST", "register/resend", { username: CC.pending.username, email: CC.pending.email });
    toast("A new verification code has been sent to your email.");
  }),
  cOpen: async el => { CC.tab = "feed"; await cdo(async () => { CC.open = await capi("GET", "posts/" + el.dataset.id); }); },
  cBack: () => { CC.open = null; cRefresh(); },
  cLike: el => cdo(async () => { if (!CC.user) throw new Error("Sign in to like posts"); await capi("POST", `posts/${el.dataset.id}/like`, {}); await cLoad(); if (CC.open) CC.open = await capi("GET", "posts/" + CC.open.id); }),
  cSave: el => cdo(async () => { if (!CC.user) throw new Error("Sign in to save posts"); await capi("POST", `posts/${el.dataset.id}/save`, {}); await cLoad(); if (CC.open) CC.open = await capi("GET", "posts/" + CC.open.id); }),
  cReport: el => cdo(async () => { if (!CC.user) throw new Error("Sign in to report"); await capi("POST", `posts/${el.dataset.id}/report`, {}); await cLoad(); }, "Reported — thank you."),
  cDelPost: el => { if (!confirm("Delete this post?")) return; cdo(async () => { await capi("DELETE", "posts/" + el.dataset.id); CC.open = null; await cLoad(); }); },
  cCLike: el => cdo(async () => { CC.open = await capi("POST", `posts/${el.dataset.id}/clike/${el.dataset.c}`, {}); }),
  cWho: el => { CC.tab = "people"; CC.q = el.dataset.u; cdo(() => cLoad("people")); },
  cJoin: el => cdo(async () => { await capi("POST", `groups/${el.dataset.id}/${el.dataset.do}`, {}); await cLoad("groups"); }),
  cGroupOpen: el => { CC.tab = "feed"; CC.group = el.dataset.id; CC.open = null; cRefresh(); }, cGroupClear: () => { CC.group = ""; cRefresh(); },
  cOpenGroupChat: el => { CC.tab = "chat"; CC.chan = { k: "group", id: el.dataset.id, title: el.dataset.t, college: !!el.dataset.c }; CC.chatOpen = true; CC.msgs = []; CC.lastN = 0; cdo(() => cLoad("chat")); },
  cChan: el => { const d = el.dataset; CC.chan = d.k === "room" ? { k: "room", title: "Public room" } : d.k === "group" ? { k: "group", id: d.id, title: d.t, college: (CC.groups || []).some(g => g.id === d.id && g.type === "college") } : { k: "dm", u: d.u, title: d.t }; CC.chatOpen = true; CC.msgs = []; CC.lastN = 0; CC.err = ""; cdo(async () => { await cFetch(true); if (CC.chan.k === "dm") CC.convos = await capi("GET", "dm"); }).then(() => cScroll(true)); render(); },
  cChatBack: () => { CC.chatOpen = false; render(); },
  cDm: el => { CC.tab = "chat"; CC.chan = { k: "dm", u: el.dataset.u, title: el.dataset.t || el.dataset.u }; CC.chatOpen = true; CC.msgs = []; cdo(() => cLoad("chat")); },
  cRepMsg: el => cdo(async () => { await capi("POST", `room/${el.dataset.n}/report`, {}); }, "Reported — thank you."),
  cFriendAdd: el => cdo(async () => { const r = await capi("POST", "friends/" + el.dataset.u, {}); CC.friends = await capi("GET", "friends"); toast(r.state === "friends" ? "You're now friends 🎉" : "Friend request sent"); }),
  cFriend: el => cdo(async () => { await capi("POST", `friends/${el.dataset.u}/${el.dataset.do}`, {}); CC.friends = await capi("GET", "friends"); }),
  cBlock: el => { if (!confirm("Block this student? They won't be able to message you.")) return; cdo(async () => { await capi("POST", "block/" + el.dataset.u, {}); CC.chan = { k: "room", title: "Public room" }; CC.chatOpen = false; CC.user = null; await cLoad("chat"); }); },
  cCopyId: () => { navigator.clipboard?.writeText(CC.user.username).then(() => toast("ID copied ✓"), () => toast("Your ID is @" + CC.user.username)); },
  cLogout: () => cdo(async () => { await capi("POST", "logout", {}).catch(() => {}); localStorage.removeItem(CT); CC.user = null; CC.chan = null; CC.tab = "feed"; await cLoad("feed"); }),
  cDeleteMe: () => { if (!confirm("Delete your community account and all your posts, comments and messages? This cannot be undone.")) return; cdo(async () => { await capi("DELETE", "me"); localStorage.removeItem(CT); CC.user = null; CC.chan = null; CC.tab = "feed"; await cLoad("feed"); }, "Account deleted"); },
  cExport: () => cdo(async () => { const d = await capi("GET", "export"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" })); a.download = "texo-community-data.json"; a.click(); })
});
Object.assign(SUBMIT, {
  cAuth: f => cdo(async () => {
    const d = Object.fromEntries(new FormData(f)), reg = CC.authMode === "register";
    if (reg) {
      const body = { username: d.username, password: d.password, name: d.name, email: d.email, phone: d.phone || "", dob: d.dob, college: d.college, domain: d.domain, skills: d.skills, interests: d.interests, dm: d.dm };
      await capi("POST", "register/start", body);
      CC.pending = { username: String(d.username).toLowerCase(), email: d.email, password: undefined };
      toast("Verification code sent — check your email ✓");
      return;
    }
    const r = await capi("POST", "login", { username: d.username, password: d.password }); localStorage.setItem(CT, r.token); CC.user = r.user; CC.tab = "feed"; await cLoad("feed");
  }, ""),
  cVerify: f => cdo(async () => {
    const d = Object.fromEntries(new FormData(f));
    const r = await capi("POST", "register/verify", { username: CC.pending.username, email_code: d.email_code });
    localStorage.setItem(CT, r.token); CC.user = r.user; CC.pending = null; CC.authMode = "login"; CC.tab = "feed"; await cLoad("feed");
  }, "Welcome! 🎉"),
  cPost: f => cdo(async () => { const d = Object.fromEntries(new FormData(f)); await capi("POST", "posts", { ...d, group: CC.group }); CC.compose = false; await cLoad("feed"); }, "Posted ✓"),
  cComment: f => cdo(async () => { const body = new FormData(f).get("body"); CC.open = await capi("POST", `posts/${f.dataset.id}/comment`, { body }); await cLoad(); }, "Comment added ✓"),
  cGroup: f => cdo(async () => { await capi("POST", "groups", Object.fromEntries(new FormData(f))); await cLoad("groups"); }, "Group created ✓"),
  cAddFriend: f => cdo(async () => { const id = String(new FormData(f).get("id") || "").trim().replace(/^@/, ""); const r = await capi("POST", "friends/" + encodeURIComponent(id), {}); CC.friends = await capi("GET", "friends"); toast(r.state === "friends" ? "You're now friends 🎉" : "Friend request sent to @" + id); }),
  cSend: async f => {
    const inp = f.querySelector("input[name=body]"), body = inp.value.trim(); if (!body || !CC.chan || CC.sending) return; CC.sending = true; CC.err = "";
    try { await capi("POST", chanPath(CC.chan), { body }); inp.value = ""; await cFetch(CC.chan.k === "dm"); const b = document.getElementById("chatMsgs"); if (b) { b.innerHTML = msgsHtml(); b.scrollTop = b.scrollHeight; } } catch (e) { CC.err = e.message; if (route() === "community") render(); }
    CC.sending = false; document.querySelector(".chatform input[name=body]")?.focus();
  }
});
let cTimer = null;
document.addEventListener("input", e => {
  const k = e.target.dataset?.input; if (k !== "cSearch" && k !== "cPeople") return;
  CC.q = e.target.value; clearTimeout(cTimer); cTimer = setTimeout(async () => { await cdo(() => cLoad(k === "cPeople" ? "people" : "feed")); const i = document.querySelector(`[data-input="${k}"]`); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 350);
});
document.addEventListener("change", e => { if (e.target.dataset?.change === "cSavedOnly") { CC.saved = e.target.checked; cRefresh(); } });
