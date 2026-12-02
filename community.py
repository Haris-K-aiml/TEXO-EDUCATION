"""TEXO student community: accounts, posts, comments, groups, direct messages, reports.

Standard library only. Data lives in community/community.json on the machine running server.py.
Safety: PBKDF2 password hashes, hashed session tokens, per-user and per-IP rate limits, duplicate/link spam checks,
3-reports-hide rule, optional admin key, DMs only when the receiver allows them (and never when blocked).
Email is collected for account verification; phone is optional. No real name is required. Handler glue lives in server.py (`handle`).
"""
import hashlib
import hmac
import json
import os
import re
import secrets
import threading
import time
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlparse
from urllib.request import Request, urlopen

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "community")
DB_FILE = os.path.join(DATA_DIR, "community.json")
lock = threading.RLock()

CATEGORIES = {
    "tech": "Programming & Technology", "ai": "AI & Machine Learning", "projects": "College Projects",
    "hack": "Hackathons & Competitions", "jobs": "Internships & Jobs", "acad": "Academic Discussions", "general": "General Student Discussions"}
KINDS = {"post": "Post", "question": "Question", "project": "Project idea", "team": "Looking for teammates", "resource": "Learning resource"}
REPORTS_TO_HIDE = 3
PBKDF_ROUNDS = 200_000
SESSION_DAYS = 30
USERNAME = re.compile(r"[a-z0-9_]{3,20}")
ID = re.compile(r"[a-f0-9]{16}")
LIMITS = {          # (max, seconds) per user
    "post": (8, 3600), "comment": (30, 3600), "dm": (60, 3600), "group": (5, 86400), "report": (20, 3600), "like": (200, 3600), "room": (30, 60), "friend": (40, 3600)}
IP_LIMITS = {
    "admin": (int(os.environ.get("TEXO_ADMIN_TRIES", "30")), 600),
    "login": (12, 600),
    "register_start": (int(os.environ.get("TEXO_SIGNUPS_PER_HOUR", "20")), 3600),
    "register_verify": (20, 600),
    "register_resend": (3, 900),
}   # independent per-visitor limits
_hits = {}
MAX_BODY = 64 * 1024
SYNC_MAX = 6 * 1024 * 1024          # a student's whole TEXO data, without AI keys


def clean(v, limit=200):
    return re.sub(r"[\x00-\x08\x0b-\x1f\x7f]", "", str(v or "")).strip()[:limit]


def tags(v, n=12):
    items = v if isinstance(v, list) else str(v or "").split(",")
    out = []
    for t in items:
        t = clean(t, 24).lower()
        if t and t not in out:
            out.append(t)
    return out[:n]


def load():
    try:
        with open(DB_FILE, encoding="utf-8") as f:
            db = json.load(f)
    except FileNotFoundError:
        db = {}
    except (json.JSONDecodeError, UnicodeDecodeError):      # never overwrite a damaged file: keep it aside and start fresh
        try:
            os.replace(DB_FILE, DB_FILE + ".corrupt-" + time.strftime("%Y%m%d-%H%M%S"))
        except OSError:
            pass
        db = {}
    for k in ("users", "sessions", "posts", "groups", "dms", "room", "gchat"):
        db.setdefault(k, {} if k in ("users", "sessions") else [])
    db.setdefault("seq", 0)
    return db


def save(db):
    os.makedirs(DATA_DIR, exist_ok=True)
    tmp = DB_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False, indent=1)
    os.replace(tmp, DB_FILE)


def allowed(bucket, who, table=LIMITS):
    limit, window = table[bucket]
    now = time.time()
    q = _hits.setdefault((bucket, who), [])
    q[:] = [t for t in q if now - t < window]
    if len(q) >= limit:
        return False
    q.append(now)
    if len(_hits) > 8000:
        for k in [k for k, v in _hits.items() if not v]:
            del _hits[k]
    return True


COLLEGE_NOISE = set("the of and for in at college university institute institution engineering technology technological science sciences arts school higher secondary matriculation government govt public private autonomous".split())


def college_tokens(name):
    return {w for w in re.split(r"[^a-z0-9]+", str(name or "").lower()) if len(w) >= 2 and w not in COLLEGE_NOISE}


def join_college(db, u):
    """Put the student in the group for their college / school (created by the first student from it)."""
    name = clean(u.get("college"), 80)
    toks = college_tokens(name)
    for g in db["groups"]:                           # leave any older college group first
        if g.get("type") == "college" and u["username"] in g["members"] and g.get("key") != " ".join(sorted(toks)):
            g["members"].remove(u["username"])
    if not toks:
        return
    key = " ".join(sorted(toks))
    for g in db["groups"]:
        if g.get("type") == "college":
            have = set(g.get("key", "").split())
            if have and (have <= toks or toks <= have):          # "anna" matches "anna chennai"
                if u["username"] not in g["members"]:
                    g["members"].append(u["username"])
                return
    db["groups"].append({"id": secrets.token_hex(8), "name": name, "desc": "Students of " + name, "cat": "general", "by": "system",
                         "members": [u["username"]], "type": "college", "key": key})


def msg_ok(db, me, body, pool):
    if len(re.findall(r"https?://", body, re.I)) > 1:
        return "Please keep it to one link per message."
    if len(body) > 40 and re.search(r"(.)\1{14,}", body):
        return "That looks like spam."
    if any(m["by"] == me["username"] and m["body"] == body for m in pool[-15:]):
        return "You already sent that."
    if re.search(r"guaranteed (income|job)|registration fee|earn .{0,20}(per day|daily)|whatsapp me", body, re.I):
        return "Messages that promise easy money or ask for fees are not allowed."
    return None


def msg_view(m):
    return {"n": m["n"], "by": m["by"], "name": m["name"], "body": m["body"], "time": m["time"]}


def hash_pw(pw, salt=None):
    salt = salt or secrets.token_hex(16)
    return salt, hashlib.pbkdf2_hmac("sha256", pw.encode("utf-8", "replace"), bytes.fromhex(salt), PBKDF_ROUNDS).hex()


def tok_hash(t):
    return hashlib.sha256(t.encode()).hexdigest()


def new_session(db, username):
    token = secrets.token_urlsafe(32)
    now = time.time()
    db["sessions"] = {k: v for k, v in db["sessions"].items() if v["exp"] > now}
    db["sessions"][tok_hash(token)] = {"u": username, "exp": now + SESSION_DAYS * 86400}
    return token


def me_of(h, db):
    t = h.headers.get("X-Community-Token", "")
    s = db["sessions"].get(tok_hash(t)) if t else None
    if not s or s["exp"] < time.time():
        return None
    u = db["users"].get(s["u"])
    return u if u and not u.get("banned") else None


def public_user(u):
    return {"username": u["username"], "name": u["name"], "college": u.get("college", ""), "domain": u.get("domain", ""), "skills": u.get("skills", []),
            "interests": u.get("interests", []), "bio": u.get("bio", ""), "joined": u["joined"], "dm": u.get("dm", "open")}


def num_in(v, lo, hi):
    try:
        x = float(v)
    except (TypeError, ValueError):
        x = 0.0
    return round(max(lo, min(hi, x)), 1)


ISO_DAY = re.compile(r"\d{4}-\d{2}-\d{2}")


def class_view(c, me, teacher):
    """Students see the class and their own choice; the teacher also sees the summaries students chose to share."""
    base = {"id": c["id"], "name": c["name"], "teacher": c["teacher"], "assignments": c["assignments"], "notes": c.get("notes", [])}
    if teacher:
        base["code"] = c["code"]
        base["members"] = [{"username": u, "name": db_name(u), "share": m["share"], "progress": m["progress"] if m["share"] else None, "at": m["at"] if m["share"] else 0} for u, m in c["members"].items()]
        base["shared"] = sum(1 for m in c["members"].values() if m["share"])
    else:
        m = c["members"].get(me["username"], {"share": False})
        base["mine"] = {"share": m["share"]}
    return base


def db_name(u):
    return u        # the teacher sees usernames; display names are not sent to classes


OTP_MINUTES = 10
OTP_TRIES = 5
OTP_TOTAL_TRIES = 10
OTP_RESEND_COOLDOWN = 60
OTP_RESENDS_PER_HOUR = 5
OTP_RESENDS_PER_DAY = 10
OTP_DEV = os.environ.get("TEXO_OTP_DEV") == "1"          # local testing only; never enable in production
EMAIL_RE = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")
PHONE_RE = re.compile(r"\+\d{10,15}")


def otp_code():
    return f"{secrets.randbelow(900000) + 100000}"


def otp_hash(code, salt):
    return hashlib.sha256((salt + str(code)).encode()).hexdigest()


def send_email_code(to, code):
    """Send OTP using Resend HTTPS API (port 443; works on Render Free)."""
    if OTP_DEV:
        print(f"[TEXO test] email code for {to}: {code}", flush=True)
        return
    api_key = os.environ.get("RESEND_API_KEY", "").strip()
    sender = os.environ.get("RESEND_FROM", "").strip()
    if not api_key or not sender:
        raise RuntimeError("Email verification is not configured. Please contact the TEXO administrator.")
    payload = {
        "from": sender,
        "to": [to],
        "subject": "Your TEXO Learning verification code",
        "text": f"Your TEXO Learning verification code is {code}. It expires in {OTP_MINUTES} minutes. If you did not request it, ignore this email.",
        "html": f"<p>Your TEXO Learning verification code is:</p><p style='font-size:28px;font-weight:bold;letter-spacing:5px'>{code}</p><p>This code expires in {OTP_MINUTES} minutes. If you did not request it, ignore this email.</p>"
    }
    request = Request(
        "https://api.resend.com/emails",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Authorization": "Bearer " + api_key, "Content-Type": "application/json", "User-Agent": "TEXO-Learning/1.0"},
        method="POST"
    )
    try:
        with urlopen(request, timeout=20) as response:
            result = json.loads(response.read(65536) or b"{}")
            if not (200 <= response.status < 300) or not result.get("id"):
                raise RuntimeError("Email provider did not accept the message.")
    except HTTPError:
        raise RuntimeError("The verification email could not be sent. Check your verified sender domain and try again.") from None
    except (URLError, TimeoutError, OSError, ValueError):
        raise RuntimeError("The verification email service is temporarily unavailable. Try again shortly.") from None


RELATIONS = {"Mother", "Father", "Guardian", "Other family member"}


def age_is_under_18(dob):
    """True/False from a YYYY-MM-DD date of birth; None when it isn't a valid date. The date itself is not stored."""
    from datetime import date
    try:
        y, m, dd = (int(x) for x in str(dob or "")[:10].split("-"))
        born = date(y, m, dd)
    except (ValueError, TypeError):
        return None
    today = date.today()
    if born > today or y < 1900:
        return None
    age = today.year - born.year - ((today.month, today.day) < (born.month, born.day))
    return age < 18


def restricted(u):
    """Under-18 accounts can read, but cannot post, chat or join until a parent or guardian has agreed."""
    return bool(u.get("minor")) and not u.get("consent")


def own_user(u, db):
    out = public_user(u)
    mine = [c for p in db["posts"] for c in p["comments"] if c["by"] == u["username"]]
    helpful = sum(1 for p in db["posts"] if p["by"] != u["username"] for c in p["comments"]
                  if c["by"] == u["username"] and len(c["body"]) >= 20 and any(x != u["username"] for x in c["likes"]))
    out["blocked"] = u.get("blocked", [])
    out["role"] = u.get("role", "student")
    out["minor"] = bool(u.get("minor"))
    out["email"] = u.get("email", ""); out["phone_last4"] = (u.get("phone") or "")[-4:]
    out["consent"] = bool(u.get("consent"))
    out["restricted"] = restricted(u)
    out["teacher_request"] = bool(u.get("teacher_request")) and out["role"] != "teacher"
    out["friends"] = u.get("friends", []); out["incoming"] = u.get("incoming", []); out["outgoing"] = u.get("outgoing", [])
    out["stats"] = {"posts": sum(1 for p in db["posts"] if p["by"] == u["username"]), "comments": len(mine), "helpful": helpful,
                    "likes": sum(len(p["likes"]) for p in db["posts"] if p["by"] == u["username"])}
    return out


def post_view(p, me, with_comments=False):
    v = {k: p[k] for k in ("id", "by", "name", "cat", "kind", "title", "body", "time", "group")}
    v["likes"] = len(p["likes"]); v["liked"] = bool(me) and me["username"] in p["likes"]
    v["saved"] = bool(me) and me["username"] in p["saves"]; v["commentCount"] = len(p["comments"])
    v["tags"] = p.get("tags", [])
    if with_comments:
        v["comments"] = [{"id": c["id"], "by": c["by"], "name": c["name"], "body": c["body"], "time": c["time"], "likes": len(c["likes"]),
                          "liked": bool(me) and me["username"] in c["likes"]} for c in p["comments"] if not c.get("hidden")]
    return v


def spammy(db, user, body, own=None):
    if len(re.findall(r"https?://", body, re.I)) > 2:
        return "Please keep it to at most 2 links."
    if len(body) > 40 and re.search(r"(.)\1{14,}", body):
        return "That looks like spam."
    recent = [x["body"] for x in db["posts"][:80] if x["by"] == user["username"]] + [c["body"] for p in db["posts"][:40] for c in p["comments"] if c["by"] == user["username"]]
    if (own if own is not None else body) in recent:
        return "You already posted this."
    if re.search(r"(whatsapp|telegram)\W{0,5}(me|group)?.{0,30}(earn|income|profit|investment)|guaranteed (income|job)|registration fee|pay .{0,20}(fee|deposit) to (get|join)", body, re.I):
        return "Posts that promise easy money or ask for fees are not allowed."
    return None


def body_json(h, limit=None):
    try:
        n = int(h.headers.get("Content-Length") or 0)
    except ValueError:
        n = 0
    if n <= 0:
        return {}
    if n > (limit or MAX_BODY):
        return None
    try:
        d = json.loads(h.rfile.read(n))
    except json.JSONDecodeError:
        return None
    return d if isinstance(d, dict) else None


def handle(h, method, path):
    """Returns True when the request was a /api/c/ request (and was answered)."""
    if not path.startswith("/api/c/"):
        return False
    parts = path[len("/api/c/"):].strip("/").split("/")
    q = {k: v[0] for k, v in parse_qs(urlparse(h.path).query).items()}
    ip = h.client_address[0]
    if os.environ.get("TEXO_BEHIND_PROXY") == "1":
        forwarded = h.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        if forwarded:
            try:
                import ipaddress
                ip = str(ipaddress.ip_address(forwarded))
            except ValueError:
                pass
    err = lambda m, c=400: h.send_json({"error": m}, c) or True
    ok = lambda o=None, c=200: h.send_json(o if o is not None else {"ok": True}, c) or True
    data = {} if method in ("GET", "DELETE") else body_json(h, SYNC_MAX if parts[0] == "sync" else None)
    if data is None:
        return err("Invalid or too large request")
    with lock:
        db = load()
        me = me_of(h, db)
        r = _route(h, method, parts, q, data, db, me, ip, err, ok)
        if r is not None:
            return r
    return err("not found", 404)


GATED = {"posts", "room", "groups", "dm", "friends", "classes"}


def _route(h, method, parts, q, d, db, me, ip, err, ok):
    a = parts[0]
    if me and restricted(me) and method != "GET" and a in GATED:
        return err("A parent or guardian needs to agree before you can do this. Ask them in Settings → Parent consent.", 403)
    # ---- accounts ----
    if a == "config" and method == "GET":
        return ok({"categories": CATEGORIES, "kinds": KINDS})
    if a == "register" and method == "POST" and len(parts) == 2 and parts[1] in ("start", "verify", "resend"):
        action = parts[1]
        bucket = {"start": "register_start", "verify": "register_verify", "resend": "register_resend"}[action]
        if not allowed(bucket, ip, IP_LIMITS):
            return err("Too many requests from this network. Please wait before trying again.", 429)
        pend = db.setdefault("pending", {})
        now = time.time()
        for k in [k for k, v in pend.items() if v.get("expires", 0) < now]:
            del pend[k]

        if action == "start":
            name = clean(d.get("username")).lower()
            pw = str(d.get("password") or "")
            email = clean(d.get("email"), 120).lower()
            phone = re.sub(r"[\s()\\-]", "", str(d.get("phone") or ""))[:16]
            if not USERNAME.fullmatch(name):
                return err("Username: 3–20 letters, numbers or _")
            if len(pw) < 8 or len(pw) > 100:
                return err("Password must be 8–100 characters")
            if not EMAIL_RE.fullmatch(email):
                return err("Enter a valid email address")
            if phone and not PHONE_RE.fullmatch(phone):
                return err("If you add a phone number, include the country code, for example +91 98765 43210")
            if name in db["users"]:
                return err("That username is taken")
            if any(u.get("email") == email for u in db["users"].values()):
                return err("That email is already used by another account")
            if phone and any(u.get("phone") == phone for u in db["users"].values()):
                return err("That phone number is already used by another account")
            minor = age_is_under_18(d.get("dob"))
            if minor is None:
                return err("Please enter your date of birth")
            salt, hp = hash_pw(pw)
            code, osalt = otp_code(), secrets.token_hex(16)
            try:
                send_email_code(email, code)
            except RuntimeError as exc:
                return err(str(exc), 503)
            pend[name] = {
                "username": name, "name": clean(d.get("name"), 40) or name,
                "salt": salt, "hash": hp, "email": email, "phone": phone, "minor": minor,
                "domain": clean(d.get("domain"), 60), "skills": tags(d.get("skills")),
                "interests": tags(d.get("interests")), "bio": clean(d.get("bio"), 200),
                "college": clean(d.get("college"), 80),
                "dm": d.get("dm") if d.get("dm") in ("off", "friends") else "open",
                "osalt": osalt, "email_hash": otp_hash(code, osalt),
                "tries": 0, "total_tries": 0, "expires": now + OTP_MINUTES * 60,
                "last_sent": now, "sent_times": [now]
            }
            save(db)
            out = {"sent": True, "minutes": OTP_MINUTES, "username": name, "email": email}
            if OTP_DEV:
                out["dev_code"] = code
            return ok(out)

        name = clean(d.get("username")).lower()
        pending = pend.get(name)
        if not pending:
            return err("No sign-up is waiting for that username. Start again.", 404)
        if pending.get("expires", 0) < now:
            del pend[name]
            save(db)
            return err("Your code has expired. Start registration again.", 410)

        if action == "resend":
            email = clean(d.get("email"), 120).lower()
            if not email or not hmac.compare_digest(email, pending.get("email", "")):
                return err("We couldn't match that pending sign-up. Start again.", 404)
            if now - float(pending.get("last_sent", 0)) < OTP_RESEND_COOLDOWN:
                wait = max(1, int(OTP_RESEND_COOLDOWN - (now - float(pending.get("last_sent", 0)))))
                return err(f"Please wait {wait} seconds before requesting another code.", 429)
            sent = [t for t in pending.get("sent_times", []) if now - t < 86400]
            if sum(1 for t in sent if now - t < 3600) >= OTP_RESENDS_PER_HOUR or len(sent) >= OTP_RESENDS_PER_DAY:
                return err("You've requested too many codes. Please try again later.", 429)
            code = otp_code()
            try:
                send_email_code(email, code)
            except RuntimeError as exc:
                return err(str(exc), 503)
            pending["osalt"] = secrets.token_hex(16)
            pending["email_hash"] = otp_hash(code, pending["osalt"])
            pending["tries"] = 0
            pending["last_sent"] = now
            pending["sent_times"] = sent + [now]
            pending["expires"] = now + OTP_MINUTES * 60
            save(db)
            out = {"sent": True, "minutes": OTP_MINUTES, "email": email}
            if OTP_DEV:
                out["dev_code"] = code
            return ok(out)

        if pending.get("tries", 0) >= OTP_TRIES or pending.get("total_tries", 0) >= OTP_TOTAL_TRIES:
            del pend[name]
            save(db)
            return err("Too many wrong codes. Please start registration again.", 429)
        code = re.sub(r"\D", "", str(d.get("email_code") or ""))
        good = len(code) == 6 and hmac.compare_digest(otp_hash(code, pending["osalt"]), pending["email_hash"])
        if not good:
            pending["tries"] = pending.get("tries", 0) + 1
            pending["total_tries"] = pending.get("total_tries", 0) + 1
            save(db)
            return err("The email code is incorrect. Check your inbox and try again.", 400)
        if name in db["users"] or any(u.get("email") == pending["email"] for u in db["users"].values()):
            del pend[name]
            save(db)
            return err("This account is already taken. Start again.", 409)
        del pend[name]
        db["users"][name] = {
            "username": name, "name": pending["name"], "salt": pending["salt"], "hash": pending["hash"],
            "joined": time.strftime("%Y-%m-%d"), "domain": pending["domain"], "skills": pending["skills"],
            "interests": pending["interests"], "bio": pending["bio"], "college": pending["college"],
            "dm": pending["dm"], "blocked": [], "groups": [], "friends": [], "incoming": [], "outgoing": [],
            "minor": pending["minor"], "email": pending["email"], "phone": pending.get("phone", "")
        }
        join_college(db, db["users"][name])
        token = new_session(db, name)
        save(db)
        return ok({"token": token, "user": own_user(db["users"][name], db)}, 201)
    if a == "consent":
        if not me:
            return err("Please sign in", 401)
        if method == "GET":
            return ok({"minor": bool(me.get("minor")), "consent": bool(me.get("consent")), "at": (me.get("consent") or {}).get("at", 0)})
        if method == "POST":
            if not me.get("minor"):
                return err("Parent consent is only needed for accounts under 18", 400)
            if d.get("agreed") is not True:
                return err("Please tick the box to confirm you agree")
            name = clean(d.get("parent_name"), 60); rel = str(d.get("relationship") or ""); contact = clean(d.get("parent_contact"), 100)
            if len(name) < 3 or rel not in RELATIONS or len(contact) < 6:
                return err("Enter the parent's or guardian's full name, relationship and a contact number")
            me["consent"] = {"at": int(time.time()), "parent_name": name, "relationship": rel, "parent_contact": contact}
            save(db); return ok(own_user(me, db))
    if a == "login" and method == "POST":
        if not allowed("login", ip, IP_LIMITS):
            return err("Too many attempts. Wait a few minutes.", 429)
        u = db["users"].get(clean(d.get("username")).lower())
        salt, hp = hash_pw(str(d.get("password") or ""), u["salt"] if u else "00" * 16)
        if not u or not hmac.compare_digest(hp, u["hash"]) or u.get("banned"):
            return err("Wrong username or password", 401)
        token = new_session(db, u["username"]); save(db)
        return ok({"token": token, "user": own_user(u, db)})
    if a == "password" and method == "POST":
        if not me:
            return err("Please sign in", 401)
        if not allowed("login", ip, IP_LIMITS):
            return err("Too many attempts. Wait a few minutes.", 429)
        old, new = str(d.get("old") or ""), str(d.get("new") or "")
        if not hmac.compare_digest(hash_pw(old, me["salt"])[1], me["hash"]):
            return err("Your current password is wrong", 403)
        if len(new) < 8 or len(new) > 100:
            return err("The new password must be 8–100 characters")
        if new == old:
            return err("Choose a password different from the current one")
        me["salt"], me["hash"] = hash_pw(new)
        keep = tok_hash(h.headers.get("X-Community-Token", ""))
        db["sessions"] = {k: v for k, v in db["sessions"].items() if v["u"] != me["username"] or k == keep}     # every other device is signed out
        save(db); return ok()
    if a == "logout" and method == "POST":
        db["sessions"].pop(tok_hash(h.headers.get("X-Community-Token", "")), None); save(db)
        return ok()
    if a == "me":
        if not me:
            return err("Please sign in", 401)
        if method == "GET":
            return ok(own_user(me, db))
        if method == "POST" and d.get("request_teacher") is True:    # anyone can ask; a moderator must approve
            if me.get("role") == "teacher":
                return ok(own_user(me, db))
            me["teacher_request"] = True
            save(db); return ok(own_user(me, db))
        if method == "POST" and d.get("request_teacher") is False:
            me["teacher_request"] = False
            save(db); return ok(own_user(me, db))
        if method == "POST":
            me["name"] = clean(d.get("name"), 40) or me["name"]; me["domain"] = clean(d.get("domain"), 60)
            me["skills"] = tags(d.get("skills")); me["interests"] = tags(d.get("interests")); me["bio"] = clean(d.get("bio"), 200)
            me["dm"] = d.get("dm") if d.get("dm") in ("off", "friends") else "open"
            if "college" in d and clean(d.get("college"), 80) != me.get("college", ""):
                me["college"] = clean(d.get("college"), 80); join_college(db, me)
            save(db)
            return ok(own_user(me, db))
        if method == "DELETE":      # delete my account and everything I wrote
            u = me["username"]; db["users"].pop(u, None)
            db["sessions"] = {k: v for k, v in db["sessions"].items() if v["u"] != u}
            db["posts"] = [p for p in db["posts"] if p["by"] != u]
            for p in db["posts"]:
                p["comments"] = [c for c in p["comments"] if c["by"] != u]
                p["likes"] = [x for x in p["likes"] if x != u]; p["saves"] = [x for x in p["saves"] if x != u]
            db["dms"] = [m for m in db["dms"] if u not in (m["from"], m["to"])]
            db["room"] = [m for m in db["room"] if m["by"] != u]; db["gchat"] = [m for m in db["gchat"] if m["by"] != u]
            for x in db["users"].values():
                for k in ("friends", "incoming", "outgoing", "blocked"):
                    if u in x.get(k, []):
                        x[k].remove(u)
            for g in db["groups"]:
                if u in g["members"]:
                    g["members"].remove(u)
            db["groups"] = [g for g in db["groups"] if g["members"]]            # a group nobody belongs to any more disappears
            save(db); return ok()
    # ---- cloud sync (any signed-in account) ----
    if a == "sync":
        if not me:
            return err("Please sign in", 401)
        if method == "GET":
            rec = db.setdefault("sync", {}).get(me["username"])
            return ok({"at": rec["at"], "data": rec["data"]} if rec else {"at": 0, "data": None})
        if method == "PUT":
            if not isinstance(d, dict) or not isinstance(d.get("data"), dict) or len(json.dumps(d["data"])) > SYNC_MAX:
                return err("That data is too big or not valid")
            db.setdefault("sync", {})[me["username"]] = {"at": int(time.time()), "data": d["data"]}
            save(db); return ok({"at": int(time.time())})
    # ---- classes: teachers create a class, students join with its code and choose what to share ----
    if a == "classes":
        if not me:
            return err("Please sign in", 401)
        db.setdefault("classes", [])
        if method == "GET" and len(parts) == 1:
            if me.get("role") == "teacher":
                mine = [c for c in db["classes"] if c["teacher"] == me["username"]]
                return ok([class_view(c, me, True) for c in mine])
            return ok([class_view(c, me, False) for c in db["classes"] if me["username"] in c["members"]])
        if method == "POST" and parts[1:] == ["create"]:
            if me.get("role") != "teacher":
                return err("Only teachers can create classes. A TEXO moderator can turn on teacher access.", 403)
            name = clean(d.get("name"), 60)
            if len(name) < 2:
                return err("Give the class a name")
            code = secrets.token_hex(3).upper()
            db["classes"].append({"id": secrets.token_hex(6), "name": name, "teacher": me["username"], "code": code, "members": {}, "assignments": []})
            save(db); return ok({"code": code}, 201)
        if method == "POST" and parts[1:] == ["join"]:
            code = clean(d.get("code"), 10).upper()
            c = next((x for x in db["classes"] if x["code"] == code), None)
            if not c:
                return err("No class with that code", 404)
            if me.get("role") == "teacher":
                return err("Teachers can't join as students", 403)
            c["members"].setdefault(me["username"], {"share": False, "progress": None, "at": 0})
            save(db); return ok({"joined": c["name"]})
        cid = parts[1] if len(parts) > 1 else ""
        c = next((x for x in db["classes"] if x["id"] == cid), None)
        if not c:
            return err("not found", 404)
        if method == "POST" and parts[2:] == ["share"]:
            m = c["members"].get(me["username"])
            if not m:
                return err("Join the class first", 403)
            m["share"] = bool(d.get("on"))
            if not m["share"]:
                m["progress"] = None
            save(db); return ok(class_view(c, me, False))
        if method == "POST" and parts[2:] == ["progress"]:
            m = c["members"].get(me["username"])
            if not m:
                return err("Join the class first", 403)
            if m["share"]:                                       # only the summary the student chooses to share
                m["progress"] = {k: num_in(d.get(k), 0, 100000) for k in ("tasksDone", "streak", "lifeScore", "focusHours")}
                m["at"] = int(time.time())
            save(db); return ok({"shared": m["share"]})
        if method == "POST" and parts[2:] == ["assign"]:
            if c["teacher"] != me["username"]:
                return err("Only the class teacher can add assignments", 403)
            title = clean(d.get("title"), 120); due = str(d.get("due") or "")[:10]
            if len(title) < 3:
                return err("Give the assignment a title")
            c["assignments"].append({"id": secrets.token_hex(4), "title": title, "due": due if ISO_DAY.fullmatch(due) else ""})
            c["assignments"] = c["assignments"][-50:]
            save(db); return ok(class_view(c, me, True))
        if method == "POST" and parts[2:] == ["notes"]:
            if c["teacher"] != me["username"]:
                return err("Only the class teacher can share notes", 403)
            title = clean(d.get("title"), 120); body = str(d.get("body") or "")[:6000]
            if len(title) < 3 or len(body.strip()) < 10:
                return err("Give the note a title (3+ characters) and some text (10+ characters)")
            c.setdefault("notes", []).append({"id": secrets.token_hex(4), "title": title, "body": body, "by": me["username"], "at": int(time.time())})
            c["notes"] = c["notes"][-50:]
            save(db); return ok(class_view(c, me, True), 201)
        if method == "DELETE" and len(parts) == 4 and parts[2] == "notes":
            if c["teacher"] != me["username"]:
                return err("Only the class teacher can remove notes", 403)
            c["notes"] = [n for n in c.get("notes", []) if n["id"] != parts[3]]
            save(db); return ok(class_view(c, me, True))
        if method == "DELETE" and len(parts) == 2 and c["teacher"] == me["username"]:
            db["classes"].remove(c); save(db); return ok()
    if a == "export" and me:
        mine = {"profile": own_user(me, db), "posts": [post_view(p, me, True) for p in db["posts"] if p["by"] == me["username"]],
                "dms": [m for m in db["dms"] if me["username"] in (m["from"], m["to"])]}
        return ok(mine)
    # ---- people ----
    if a == "people" and method == "GET":
        if not me:
            return err("Please sign in", 401)
        term = clean(q.get("q"), 40).lower(); out = []
        for u in db["users"].values():
            if u.get("banned"):
                continue
            hay = " ".join([u["username"], u["name"], u.get("domain", ""), u.get("bio", "")] + u.get("skills", []) + u.get("interests", [])).lower()
            if not term or all(w in hay for w in term.split()):
                out.append(public_user(u))
        return ok(out[:50])
    # ---- moderator tools (need the admin key, not a student account) ----
    if a == "admin":
        if not allowed("admin", ip, IP_LIMITS):
            return err("Too many attempts. Wait a few minutes.", 429)
        if ip not in ("127.0.0.1", "::1"):                          # moderator tools exist only on the computer that runs the server
            return err("Moderator tools are only available on the computer running TEXO", 403)
        if not h.admin_ok():
            return err("Wrong or missing admin key", 403)
        if method == "GET" and parts[1:] == ["overview"]:
            flagged = [p for p in db["posts"] if p.get("hidden") or p.get("reporters")]
            return ok({"counts": {"users": len(db["users"]), "posts": len(db["posts"]), "groups": len(db["groups"]), "room": len(db["room"])},
                       "users": [{"username": u["username"], "name": u["name"], "college": u.get("college", ""), "joined": u["joined"], "banned": bool(u.get("banned")), "teacher": u.get("role") == "teacher", "teacher_request": bool(u.get("teacher_request")) and u.get("role") != "teacher",
                                  "posts": sum(1 for p in db["posts"] if p["by"] == u["username"])} for u in sorted(db["users"].values(), key=lambda x: x["joined"], reverse=True)[:200]],
                       "posts": [{"id": p["id"], "by": p["by"], "title": p["title"], "body": p["body"][:300], "reports": len(p.get("reporters", [])), "hidden": bool(p.get("hidden"))} for p in flagged[:100]],
                       "room": [{"n": m["n"], "by": m["by"], "body": m["body"], "reports": len(m.get("reporters", []))} for m in db["room"] if m.get("hidden") or m.get("reporters")][:100]})
        if method == "POST" and len(parts) == 3 and parts[1] == "teacher":
            u = db["users"].get(parts[2])
            if not u:
                return err("not found", 404)
            u["role"] = "teacher" if d.get("on") else "student"
            save(db); return ok({"role": u["role"]})
        if method == "POST" and len(parts) == 3 and parts[1] == "ban":
            u = db["users"].get(parts[2])
            if not u:
                return err("not found", 404)
            u["banned"] = not u.get("banned")
            if u["banned"]:
                db["sessions"] = {k: v for k, v in db["sessions"].items() if v["u"] != u["username"]}
            save(db); return ok({"banned": u["banned"]})
        if len(parts) == 4 and parts[1] == "post" and ID.fullmatch(parts[2]):
            p = next((x for x in db["posts"] if x["id"] == parts[2]), None)
            if not p:
                return err("not found", 404)
            if method == "POST" and parts[3] == "unhide":
                p["hidden"] = False; p["reporters"] = []; save(db); return ok()
            if method == "DELETE" and parts[3] == "delete":
                db["posts"].remove(p); save(db); return ok()
        if len(parts) == 4 and parts[1] == "room" and parts[2].isdigit():
            m = next((x for x in db["room"] if x["n"] == int(parts[2])), None)
            if not m:
                return err("not found", 404)
            if method == "POST" and parts[3] == "unhide":
                m["hidden"] = False; m["reporters"] = []; save(db); return ok()
            if method == "DELETE" and parts[3] == "delete":
                db["room"].remove(m); save(db); return ok()
        return err("not found", 404)
    # everything below needs sign-in
    if not me:
        if a in ("posts", "groups") and method == "GET" and len(parts) == 1:
            pass
        else:
            return err("Please sign in", 401)
    # ---- posts ----
    if a == "posts":
        if method == "GET" and len(parts) == 1:
            cat, kind, term, grp = q.get("cat", ""), q.get("kind", ""), clean(q.get("q"), 60).lower(), q.get("group", "")
            saved = q.get("saved") == "1" and me
            out = [p for p in db["posts"] if not p.get("hidden") and (not cat or p["cat"] == cat) and (not kind or p["kind"] == kind) and (not grp or p["group"] == grp)
                   and (not saved or me["username"] in p["saves"]) and (not term or term in (p["title"] + " " + p["body"] + " " + " ".join(p.get("tags", []))).lower())
                   and not (me and p["by"] in me.get("blocked", []))]
            return ok([post_view(p, me) for p in out[:100]])
        if method == "POST" and len(parts) == 1:
            if not allowed("post", me["username"]):
                return err("You're posting quite fast — please wait a bit.", 429)
            title, body = clean(d.get("title"), 120), clean(d.get("body"), 4000)
            cat, kind, grp = str(d.get("cat")), str(d.get("kind")), str(d.get("group") or "")
            if cat not in CATEGORIES or kind not in KINDS or len(title) < 4 or len(body) < 10:
                return err("Choose a category and type, add a title (4+ chars) and some details (10+ chars)")
            if grp and not any(g["id"] == grp and me["username"] in g["members"] for g in db["groups"]):
                return err("Join the group first")
            bad = spammy(db, me, title + " " + body, body)
            if bad:
                return err(bad)
            p = {"id": secrets.token_hex(8), "by": me["username"], "name": me["name"], "cat": cat, "kind": kind, "title": title, "body": body, "group": grp,
                 "tags": tags(d.get("tags"), 6), "time": int(time.time()), "likes": [], "saves": [], "comments": [], "reporters": [], "hidden": False}
            db["posts"].insert(0, p); db["posts"] = db["posts"][:3000]; save(db)
            return ok(post_view(p, me), 201)
        pid = parts[1] if len(parts) > 1 else ""
        p = next((x for x in db["posts"] if x["id"] == pid), None) if ID.fullmatch(pid) else None
        if not p or (p.get("hidden") and (not me or p["by"] != me["username"]) and not h.admin_ok()):
            return err("not found", 404)
        act = parts[2] if len(parts) > 2 else ""
        if method == "GET" and not act:
            return ok(post_view(p, me, True))
        if method == "DELETE" and not act:
            if p["by"] != me["username"] and not h.admin_ok():
                return err("forbidden", 403)
            db["posts"].remove(p); save(db); return ok()
        if method == "POST" and act in ("like", "save"):
            if not allowed("like", me["username"]):
                return err("Slow down a little", 429)
            lst = p["likes" if act == "like" else "saves"]
            if me["username"] in lst:
                lst.remove(me["username"])
            else:
                lst.append(me["username"])
            save(db); return ok(post_view(p, me))
        if method == "POST" and act == "comment":
            if not allowed("comment", me["username"]):
                return err("You're commenting quite fast — please wait a bit.", 429)
            body = clean(d.get("body"), 2000)
            if len(body) < 2:
                return err("Write something first")
            bad = spammy(db, me, body)
            if bad:
                return err(bad)
            p["comments"].append({"id": secrets.token_hex(8), "by": me["username"], "name": me["name"], "body": body, "time": int(time.time()), "likes": [], "reporters": []})
            save(db); return ok(post_view(p, me, True), 201)
        if method == "POST" and act == "clike" and len(parts) == 4:
            c = next((x for x in p["comments"] if x["id"] == parts[3]), None)
            if not c:
                return err("not found", 404)
            if me["username"] == c["by"]:
                return err("You can't like your own answer")
            (c["likes"].remove if me["username"] in c["likes"] else c["likes"].append)(me["username"]); save(db)
            return ok(post_view(p, me, True))
        if method == "POST" and act == "report":
            if not allowed("report", me["username"]):
                return err("Too many reports", 429)
            if me["username"] not in p["reporters"]:
                p["reporters"].append(me["username"])
            if len(p["reporters"]) >= REPORTS_TO_HIDE:
                p["hidden"] = True
            save(db); return ok({"ok": True, "hidden": p["hidden"]})
        if method == "POST" and act == "unhide" and h.admin_ok():
            p["hidden"] = False; p["reporters"] = []; save(db); return ok()
    # ---- public room (everyone signed in can talk) ----
    if a == "room":
        pool = db["room"]
        if method == "GET" and len(parts) == 1:
            after = int(q.get("after", "0") or 0) if str(q.get("after", "0")).isdigit() else 0
            msgs = [m for m in pool if m["n"] > after and not m.get("hidden")]
            return ok([msg_view(m) for m in (msgs[-80:] if after == 0 else msgs[:100])])
        if method == "POST" and len(parts) == 1:
            if not allowed("room", me["username"]):
                return err("You're sending messages quite fast — please wait a bit.", 429)
            body = clean(d.get("body"), 500)
            if not body:
                return err("Write something first")
            bad = msg_ok(db, me, body, pool)
            if bad:
                return err(bad)
            db["seq"] += 1
            pool.append({"n": db["seq"], "by": me["username"], "name": me["name"], "body": body, "time": int(time.time()), "reporters": [], "hidden": False}); del pool[:-500]
            save(db); return ok(None, 201)
        if method == "POST" and len(parts) == 3 and parts[2] == "report" and parts[1].isdigit():
            m = next((x for x in pool if x["n"] == int(parts[1])), None)
            if m and me["username"] not in m["reporters"]:
                m["reporters"].append(me["username"])
                if len(m["reporters"]) >= REPORTS_TO_HIDE:
                    m["hidden"] = True
                save(db)
            return ok()
    # ---- group chat (members only) ----
    if a == "groups" and len(parts) == 3 and parts[2] == "chat":
        g = next((x for x in db["groups"] if x["id"] == parts[1]), None)
        if not g or me["username"] not in g["members"]:
            return err("Join the group to chat", 403)
        pool = [m for m in db["gchat"] if m["g"] == g["id"]]
        if method == "GET":
            after = int(q.get("after", "0")) if str(q.get("after", "0")).isdigit() else 0
            msgs = [m for m in pool if m["n"] > after]
            return ok([msg_view(m) for m in (msgs[-80:] if after == 0 else msgs[:100])])
        if method == "POST":
            if not allowed("room", me["username"]):
                return err("You're sending messages quite fast — please wait a bit.", 429)
            body = clean(d.get("body"), 500)
            if not body:
                return err("Write something first")
            bad = msg_ok(db, me, body, pool)
            if bad:
                return err(bad)
            db["seq"] += 1
            db["gchat"].append({"n": db["seq"], "g": g["id"], "by": me["username"], "name": me["name"], "body": body, "time": int(time.time())}); del db["gchat"][:-3000]
            save(db); return ok(None, 201)
    # ---- friends (add by ID) ----
    if a == "friends":
        for k in ("friends", "incoming", "outgoing"):
            me.setdefault(k, [])
        def people(names):
            return [public_user(db["users"][n]) for n in names if n in db["users"]]
        if method == "GET" and len(parts) == 1:
            return ok({"friends": people(me["friends"]), "incoming": people(me["incoming"]), "outgoing": people(me["outgoing"])})
        if len(parts) >= 2:
            t = clean(parts[1]).lower(); other = db["users"].get(t)
            if method == "POST" and len(parts) == 2:
                if not allowed("friend", me["username"]):
                    return err("Too many friend requests — try later.", 429)
                if not other or other["username"] == me["username"]:
                    return err("No student with that ID", 404)
                if me["username"] in other.get("blocked", []) or t in me.get("blocked", []):
                    return err("You can't send a request to this student.", 403)
                if t in me["friends"]:
                    return ok({"state": "friends"})
                if t in me["incoming"]:                                  # they already asked me: accept
                    me["incoming"].remove(t); other.get("outgoing", []).remove(me["username"]) if me["username"] in other.get("outgoing", []) else None
                    me["friends"].append(t); other.setdefault("friends", []).append(me["username"]); save(db); return ok({"state": "friends"})
                if t not in me["outgoing"]:
                    me["outgoing"].append(t); other.setdefault("incoming", []).append(me["username"])
                save(db); return ok({"state": "requested"})
            if method == "POST" and len(parts) == 3 and parts[2] in ("accept", "decline") and other:
                if t in me["incoming"]:
                    me["incoming"].remove(t)
                    if me["username"] in other.get("outgoing", []):
                        other["outgoing"].remove(me["username"])
                    if parts[2] == "accept":
                        me["friends"].append(t); other.setdefault("friends", []).append(me["username"])
                    save(db)
                return ok()
            if method == "DELETE" and len(parts) == 2 and other:
                for x, y in ((me, t), (other, me["username"])):
                    for k in ("friends", "incoming", "outgoing"):
                        if y in x.get(k, []):
                            x[k].remove(y)
                save(db); return ok()
    # ---- groups ----
    if a == "groups":
        if method == "GET":
            term = clean(q.get("q"), 40).lower()
            return ok([{"id": g["id"], "name": g["name"], "cat": g["cat"], "desc": g["desc"], "members": len(g["members"]), "mine": bool(me) and me["username"] in g["members"], "by": g["by"], "type": g.get("type", "study")}
                       for g in db["groups"] if (me or g.get("type") != "college") and (not term or term in (g["name"] + g["desc"]).lower())][:100])
        if method == "POST" and len(parts) == 1:
            if not allowed("group", me["username"]):
                return err("You can create a few groups per day.", 429)
            name, desc, cat = clean(d.get("name"), 50), clean(d.get("desc"), 200), str(d.get("cat"))
            if len(name) < 3 or cat not in CATEGORIES:
                return err("Give the group a name (3+ chars) and a category")
            bad = spammy(db, me, name + " " + desc)
            if bad:
                return err(bad)
            g = {"id": secrets.token_hex(8), "name": name, "desc": desc, "cat": cat, "by": me["username"], "members": [me["username"]]}
            db["groups"].append(g); save(db); return ok({"id": g["id"]}, 201)
        g = next((x for x in db["groups"] if x["id"] == (parts[1] if len(parts) > 1 else "")), None)
        if g and method == "POST" and len(parts) == 3 and parts[2] in ("join", "leave"):
            if g.get("type") == "college":
                return err("College groups are joined by entering your college in Settings", 403)
            if parts[2] == "join" and me["username"] not in g["members"]:
                g["members"].append(me["username"])
            elif parts[2] == "leave" and me["username"] in g["members"]:
                g["members"].remove(me["username"])
            save(db); return ok()
    # ---- direct messages (only if the receiver allows them; blocks respected) ----
    if a == "dm":
        if method == "GET" and len(parts) == 1:
            convo = {}
            for m in db["dms"]:
                if me["username"] in (m["from"], m["to"]):
                    other = m["to"] if m["from"] == me["username"] else m["from"]
                    if other in me.get("blocked", []):
                        continue
                    convo[other] = m
            return ok([{"with": o, "name": db["users"].get(o, {}).get("name", o), "last": m["body"][:80], "time": m["time"], "unread": m["to"] == me["username"] and not m["read"]}
                       for o, m in sorted(convo.items(), key=lambda kv: -kv[1]["time"])])
        other = parts[1] if len(parts) > 1 else ""
        peer = db["users"].get(other)
        if not peer:
            return err("not found", 404)
        if method == "GET":
            msgs = [m for m in db["dms"] if {m["from"], m["to"]} == {me["username"], other}]
            for m in msgs:
                if m["to"] == me["username"]:
                    m["read"] = True
            save(db)
            return ok([{"from": m["from"], "body": m["body"], "time": m["time"]} for m in msgs[-100:]])
        if method == "POST":
            if other == me["username"]:
                return err("You can't message yourself")
            if peer.get("dm") == "off" or (peer.get("dm") == "friends" and me["username"] not in peer.get("friends", [])) or me["username"] in peer.get("blocked", []) or other in me.get("blocked", []):
                return err("This student isn't accepting messages.", 403)
            if not allowed("dm", me["username"]):
                return err("You're sending messages quite fast — please wait a bit.", 429)
            body = clean(d.get("body"), 1000)
            if len(body) < 1:
                return err("Write something first")
            if len(re.findall(r"https?://", body, re.I)) > 1:
                return err("Please keep it to one link per message.")
            db["dms"].append({"from": me["username"], "to": other, "body": body, "time": int(time.time()), "read": False}); db["dms"] = db["dms"][-5000:]
            save(db); return ok(None, 201)
    if a == "block" and len(parts) == 2 and method == "POST":
        t = parts[1]
        if t in db["users"] and t != me["username"]:
            bl = me.setdefault("blocked", [])
            (bl.remove if t in bl else bl.append)(t); save(db)
        return ok({"blocked": me.get("blocked", [])})
    return None


# ---------- managed AI: TEXO's own key for every signed-in student, with a daily limit ----------
MANAGED_KEY = os.environ.get("TEXO_MANAGED_GROQ_KEY", "").strip()          # set this on the server only; never sent to browsers
MANAGED_MODEL = os.environ.get("TEXO_MANAGED_MODEL", "allam-2-7b")
MANAGED_MODELS = {MANAGED_MODEL}
MANAGED_DAILY_LIMIT = int(os.environ.get("TEXO_MANAGED_DAILY", "30"))      # AI messages per signed-in student per day
MANAGED_VISITOR_DAILY = int(os.environ.get("TEXO_MANAGED_VISITOR_DAILY", "10"))   # per network address for people who are not signed in
MANAGED_MAX_TOKENS = 2048


def managed(h, method, path):
    """Answers /api/managed/... Returns True when handled."""
    if path not in ("/api/managed/status", "/api/managed/models", "/api/managed/chat/completions"):
        return False
    with lock:
        db = load()
        me = me_of(h, db)
    # everyone can use TEXO's AI: signed-in students per account, visitors per network address (smaller limit)
    ip = h.client_address[0]
    if os.environ.get("TEXO_BEHIND_PROXY") == "1":
        forwarded = h.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        if forwarded:
            try:
                import ipaddress
                ip = str(ipaddress.ip_address(forwarded))
            except ValueError:
                pass
    who = "user:" + me["username"] if me else "ip:" + hashlib.sha256(ip.encode()).hexdigest()[:16]
    today = time.strftime("%Y-%m-%d")
    with lock:
        db = load()
        used = db.get("managed", {}).get(who, {}).get(today, 0)
    limit = MANAGED_DAILY_LIMIT if me else MANAGED_VISITOR_DAILY
    if path == "/api/managed/status":
        h.send_json({"available": bool(MANAGED_KEY), "allowed": True, "used": used, "limit": limit, "model": MANAGED_MODEL}); return True
    if not MANAGED_KEY:
        h.send_json({"error": {"message": "AI is not set up on this TEXO server yet. Please try again later."}}, 503); return True
    if used >= limit:
        h.send_json({"error": {"message": f"You've used today's AI messages ({limit})." + ("" if me else " Sign in to get more.") + " Try again tomorrow."}}, 429); return True
    if method == "GET":                                             # the model list is fixed, so the browser never sees the provider's list
        h.send_json({"data": [{"id": m} for m in sorted(MANAGED_MODELS)]}); return True
    if method == "POST":
        d = body_json(h, 2 * 1024 * 1024)
        if not isinstance(d, dict) or not isinstance(d.get("messages"), list):
            h.send_json({"error": {"message": "Invalid request"}}, 400); return True
        model = d.get("model") if d.get("model") in MANAGED_MODELS else MANAGED_MODEL
        body = json.dumps({"model": model, "messages": d["messages"][-40:], "max_tokens": min(MANAGED_MAX_TOKENS, int(d.get("max_tokens") or 1024)), "temperature": 0.4}).encode()
        req = Request("https://api.groq.com/openai/v1/chat/completions", data=body, method="POST",
                      headers={"Content-Type": "application/json", "Authorization": "Bearer " + MANAGED_KEY, "User-Agent": "TEXO/1.0"})
        try:
            with urlopen(req, timeout=120) as r:
                status, payload = r.status, r.read()
        except HTTPError as e:
            status, payload = e.code, e.read()
        except (URLError, TimeoutError, OSError):
            h.send_json({"error": {"message": "Could not reach the AI service. Try again in a minute."}}, 502); return True
        if status < 300:
            with lock:                                               # count only successful answers
                db = load(); db.setdefault("managed", {})[who] = {today: used + 1}
                save(db)
        h.send_response(status); h.send_header("Content-Type", "application/json; charset=utf-8"); h.send_header("Content-Length", str(len(payload))); h.send_header("Cache-Control", "no-store"); h.end_headers(); h.wfile.write(payload)
        return True
    return False
