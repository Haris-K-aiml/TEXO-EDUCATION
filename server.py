"""TEXO community server.

Serves the TEXO app and a PUBLIC question-paper library that every student
using this server can browse. Standard library only - no pip install needed.

    python server.py                 -> http://localhost:8000 (this computer)
    set HOST=0.0.0.0 & python server.py   (Windows cmd)  -> share on your Wi-Fi/LAN
    $env:HOST="0.0.0.0"; python server.py (PowerShell)
"""
import base64
import hashlib
import binascii
import json
import os
import re
import secrets
import threading
import time
import uuid
import community
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, quote, urlparse
from urllib.request import Request, urlopen

# Free AI providers TEXO may talk to. The proxy ONLY forwards to these fixed base URLs
# (never to a URL supplied by the browser), and only to their /models and /chat/completions routes.
LLM_PROVIDERS = {
    "groq": "https://api.groq.com/openai/v1",
    "openrouter": "https://openrouter.ai/api/v1",
}
LLM_ROUTE = re.compile(r"/api/llm/(groq|openrouter)/(models|chat/completions)")
MAX_LLM_BODY = 2 * 1024 * 1024

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT, "community")
FILES_DIR = os.path.join(DATA_DIR, "papers")
META_FILE = os.path.join(DATA_DIR, "papers.json")
FEEDBACK_FILE = os.path.join(DATA_DIR, "feedback.json")
BACKUP_DIR = os.path.join(ROOT, "backups")          # automatic backups of the student's data (this PC only)
BACKUP_NAME = re.compile(r"backup-\d{8}-\d{6}\.json")
MAX_BACKUP = 8 * 1024 * 1024
KEEP_BACKUPS = 15
REPORTS_TO_HIDE = 3                                    # a paper reported by 3 different people is hidden
ADMIN_KEY = os.environ.get("TEXO_ADMIN_KEY", "")
MAX_PDF = 15 * 1024 * 1024          # 15 MB per paper
MAX_BODY = MAX_PDF * 4 // 3 + 64 * 1024  # base64 overhead + metadata
PAPER_ID = re.compile(r"[a-f0-9]{32}")
PUBLIC_FILES = {"/", "/index.html", "/styles.css", "/data.js", "/agents.js", "/app.js", "/features.js", "/life.js", "/community.js", "/scholar.js", "/intern.js", "/skills.js", "/comm.js", "/hub.js", "/account.js", "/admin.js", "/classes.js", "/weekly.js", "/privacy.js", "/media.js",
                "/sw.js", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png",
                "/icons/maskable-512.png", "/icons/apple-touch-icon.png",
                "/vendor/pdfjs/pdf.min.mjs", "/vendor/pdfjs/pdf.worker.min.mjs"}

os.makedirs(FILES_DIR, exist_ok=True)
lock = threading.Lock()

# ---------- security settings ----------
BIND_HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "8765"))
LOOPBACK = {"127.0.0.1", "::1", "localhost"}
BEHIND_PROXY = os.environ.get("TEXO_BEHIND_PROXY") == "1"     # set when a trusted reverse proxy (e.g. Caddy) on this same machine forwards requests


def client_ip(h):
    """The visitor's real address. Forwarded addresses are believed only when the request really came from the local proxy."""
    peer = h.client_address[0]
    fwd = h.headers.get("X-Forwarded-For", "")
    if BEHIND_PROXY and peer in LOOPBACK and fwd:
        return fwd.split(",")[0].strip()[:64]
    return peer
# Host names the browser may use to reach TEXO. Blocks "DNS rebinding" attacks against the local server.
# Sharing on Wi-Fi/LAN? add your PC's address, e.g.  $env:TEXO_HOSTNAMES="192.168.1.20"
ALLOWED_HOSTS = {f"localhost:{PORT}", f"127.0.0.1:{PORT}", f"[::1]:{PORT}"} | {
    f"{h.strip()}:{PORT}" for h in os.environ.get("TEXO_HOSTNAMES", "").split(",") if h.strip()} | {
    h.strip() for h in os.environ.get("TEXO_HOSTNAMES", "").split(",") if h.strip()}          # a public https domain is sent without a port
CHECK_HOST = BIND_HOST in LOOPBACK or bool(os.environ.get("TEXO_HOSTNAMES"))
# requests allowed per client IP: (max, seconds)
RATE_LIMITS = {"llm": (40, 60), "paper": (10, 3600), "feedback": (10, 3600), "delete": (30, 3600), "admin": (10, 3600), "report": (20, 3600), "backup": (120, 3600), "image": (12, 600)}
_hits = {}
_admin_tries = {}                                           # failed admin-key guesses per address
admin_lock = threading.Lock()
# Browser lockdown for the app page: only TEXO's own scripts + pdf.js, and network calls only to the free AI services.
CSP = ("default-src 'self'; script-src 'self'; worker-src 'self'; "
       "connect-src 'self' https://generativelanguage.googleapis.com https://api.groq.com "
       "https://openrouter.ai; "
       "img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; object-src 'none'; "
       "base-uri 'none'; form-action 'self'; frame-ancestors 'none'; manifest-src 'self'")


def rate_ok(bucket, ip):
    limit, window = RATE_LIMITS[bucket]
    now = time.time()
    with lock:
        q = _hits.setdefault((bucket, ip), [])
        q[:] = [t for t in q if now - t < window]
        if len(_hits) > 5000:   # forget idle clients
            for k in [k for k, v in _hits.items() if not v]:
                del _hits[k]
        if len(q) >= limit:
            return False
        q.append(now)
        return True


def load_papers():
    try:
        with open(META_FILE, encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return []


def save_papers(items):
    tmp = META_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=1)
    os.replace(tmp, META_FILE)


def clean(value, limit=120):
    """Strip control characters and cap length of user-supplied metadata."""
    return re.sub(r"[\x00-\x1f\x7f]", "", str(value or "")).strip()[:limit]


def public_view(item):
    return {k: v for k, v in item.items() if k not in ("token", "reporters", "hidden")}


IMG_HOST = "https://image.pollinations.ai/prompt/"      # free picture service; the browser never contacts it directly
IMG_BLOCK = re.compile(r"\b(nude|naked|nsfw|porn|sex(y|ual)?|erotic|gore|blood|kill|weapon|gun|bomb|suicide|self.?harm|drug)s?\b", re.I)
MAX_IMG = 3 * 1024 * 1024


def list_backups():
    if not os.path.isdir(BACKUP_DIR):
        return []
    names = sorted((f for f in os.listdir(BACKUP_DIR) if BACKUP_NAME.fullmatch(f)), reverse=True)
    return [{"name": f, "size": os.path.getsize(os.path.join(BACKUP_DIR, f)),
             "time": time.strftime("%Y-%m-%d %H:%M", time.strptime(f[7:22], "%Y%m%d-%H%M%S"))} for f in names]


class Handler(SimpleHTTPRequestHandler):
    timeout = 30   # seconds a client may stay silent before the connection is closed
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".webmanifest": "application/manifest+json", ".js": "text/javascript",
                      ".mjs": "text/javascript"}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        # App files: always revalidate so students get updates immediately (304 if unchanged).
        if urlparse(self.path).path in PUBLIC_FILES:
            self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        if urlparse(self.path).path in ("/", "/index.html"):
            self.send_header("Content-Security-Policy", CSP)
            self.send_header("X-Frame-Options", "DENY")
            self.send_header("Permissions-Policy", "camera=(), geolocation=(), payment=(), microphone=(self)")
        super().end_headers()

    # ---------- request guards ----------
    def host_ok(self):
        """Reject requests whose Host header isn't TEXO's own (DNS-rebinding protection)."""
        if CHECK_HOST and self.headers.get("Host", "") not in ALLOWED_HOSTS:
            self.send_json({"error": "forbidden host"}, 403)
            return False
        return True

    def same_site_ok(self, need_json=True):
        """State-changing requests must come from TEXO's own page, not from another website (CSRF protection)."""
        origin = self.headers.get("Origin")
        if origin and urlparse(origin).netloc != self.headers.get("Host"):
            self.send_json({"error": "cross-site request blocked"}, 403)
            return False
        if self.headers.get("Sec-Fetch-Site", "same-origin") not in ("same-origin", "none"):
            self.send_json({"error": "cross-site request blocked"}, 403)
            return False
        # application/json can't be sent cross-site without a CORS preflight, which TEXO never approves
        if need_json and not self.headers.get("Content-Type", "").lower().startswith("application/json"):
            self.send_json({"error": "Content-Type must be application/json"}, 415)
            return False
        return True

    def local_only(self):
        """Backups hold personal data: only the computer running TEXO may read or write them."""
        if client_ip(self) not in LOOPBACK:
            self.send_json({"error": "backups are only available on the computer running TEXO"}, 403)
            return False
        return True

    def admin_ok(self):
        """The admin key only counts when the request comes from the computer running TEXO, and guesses are rate limited."""
        given = self.headers.get("X-Admin-Key", "")
        ip = client_ip(self)
        if not ADMIN_KEY or not given or ip not in LOOPBACK:
            return False
        now = time.time()
        with admin_lock:                                       # its own lock: admin_ok is called while the main lock is held
            tries = [t for t in _admin_tries.get(ip, []) if now - t < 600]
            if len(tries) >= 30:
                _admin_tries[ip] = tries
                return False
            good = secrets.compare_digest(given.encode("utf-8"), ADMIN_KEY.encode("utf-8"))
            if not good:
                tries.append(now)
            _admin_tries[ip] = tries
        return good

    def do_HEAD(self):                      # HEAD would otherwise reach the file server without the allowlist and Host checks
        self.send_response(405)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def limited(self, bucket):
        if not rate_ok(bucket, client_ip(self)):
            self.send_json({"error": {"message": "Too many requests — please wait a little and try again."}}, 429)
            return True
        return False

    def log_message(self, fmt, *args):  # quieter console
        if not self.path.startswith("/api/health"):
            super().log_message(fmt, *args)

    def send_json(self, obj, code=200):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    # ---------- free AI proxy: /api/llm/<provider>/(models|chat/completions) ----------
    def proxy_llm(self, provider, route, body=None):
        if self.limited("llm"):
            return
        url = f"{LLM_PROVIDERS[provider]}/{route}"
        headers = {"Content-Type": "application/json", "User-Agent": "TEXO/1.0"}
        auth = self.headers.get("Authorization", "")
        if auth.startswith("Bearer ") and len(auth) < 500:
            headers["Authorization"] = auth          # the student's own key, passed straight through, never stored
        if provider == "openrouter":
            headers["X-Title"] = "TEXO"
        try:
            with urlopen(Request(url, data=body, headers=headers, method="POST" if body else "GET"), timeout=120) as r:
                status, payload = r.status, r.read()
        except HTTPError as e:
            status, payload = e.code, e.read()
        except (URLError, TimeoutError, OSError) as e:
            reason = f"Could not reach {provider}"
            return self.send_json({"error": {"message": f"{reason} ({getattr(e, 'reason', e)})"}}, 502)
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload)

    # ---------- GET ----------
    def do_GET(self):
        path = urlparse(self.path).path
        if not self.host_ok():
            return

        if path == "/api/health":
            return self.send_json({"ok": True, "app": "TEXO"})
        if path.startswith("/api/managed/") and community.managed(self, "GET", path):
            return
        if community.handle(self, "GET", path):
            return
        if path == "/api/image":
            return self.make_image()

        m = LLM_ROUTE.fullmatch(path)
        if m and m.group(2) == "models":
            return self.proxy_llm(m.group(1), "models")

        if path == "/api/papers":
            with lock:
                items = load_papers()
            return self.send_json([public_view(i) for i in items if not i.get("hidden")])

        if path == "/api/backups":
            if not self.local_only():
                return
            return self.send_json(list_backups())

        bm = re.fullmatch(r"/api/backups/(backup-\d{8}-\d{6}\.json)", path)
        if bm:
            if not self.local_only():
                return
            fp = os.path.join(BACKUP_DIR, bm.group(1))
            if not os.path.isfile(fp):
                return self.send_json({"error": "not found"}, 404)
            with open(fp, "rb") as f:
                data = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)
            return

        if path == "/api/feedback":
            # Only the app owner can read feedback: start the server with TEXO_ADMIN_KEY set.
            if self.limited("admin"):
                return
            given = self.headers.get("X-Admin-Key", "")
            if not ADMIN_KEY or not secrets.compare_digest(given.encode("utf-8"), ADMIN_KEY.encode("utf-8")):
                return self.send_json({"error": "admin key required"}, 403)
            with lock:
                try:
                    with open(FEEDBACK_FILE, encoding="utf-8") as f:
                        return self.send_json(json.load(f))
                except (FileNotFoundError, json.JSONDecodeError):
                    return self.send_json([])

        m = re.fullmatch(r"/api/papers/([a-f0-9]{32})\.pdf", path)
        if m:
            file_path = os.path.join(FILES_DIR, m.group(1) + ".pdf")
            if not os.path.isfile(file_path):
                return self.send_json({"error": "not found"}, 404)
            with open(file_path, "rb") as f:
                data = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "application/pdf")
            self.send_header("Content-Disposition", f'inline; filename="paper-{m.group(1)[:8]}.pdf"')
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Content-Security-Policy", "sandbox")
            self.end_headers()
            self.wfile.write(data)
            return

        if path == "/favicon.ico":
            self.path = "/icons/icon-192.png"
            return super().do_GET()

        # Only the app's own files are served - never community data or this script.
        if path not in PUBLIC_FILES:
            return self.send_json({"error": "not found"}, 404)
        return super().do_GET()

    # ---------- POST /api/feedback ----------
    def make_image(self):
        """Free AI picture maker. Only a short, filtered text prompt leaves this PC, to one fixed host."""
        if not self.same_site_ok(need_json=False) or self.limited("image"):
            return
        prompt = clean(parse_qs(urlparse(self.path).query).get("prompt", [""])[0], 300)
        if len(prompt) < 3:
            return self.send_json({"error": "Describe the picture in a few words."}, 400)
        if IMG_BLOCK.search(prompt):
            return self.send_json({"error": "That prompt isn't allowed. Try a school-friendly description."}, 400)
        url = IMG_HOST + quote(prompt + ", clean educational illustration") + "?width=768&height=512&nologo=true&safe=true"
        try:
            with urlopen(Request(url, headers={"User-Agent": "TEXO-student-app"}), timeout=60) as r:
                ctype = r.headers.get("Content-Type", "")
                data = r.read(MAX_IMG + 1)
        except (HTTPError, URLError, TimeoutError, OSError):
            return self.send_json({"error": "The free picture service is busy or unreachable. Try again in a minute."}, 502)
        if not ctype.startswith("image/jpeg") and not ctype.startswith("image/png") or len(data) > MAX_IMG:
            return self.send_json({"error": "The picture service sent something unexpected."}, 502)
        self.send_response(200)
        self.send_header("Content-Type", "image/jpeg" if ctype.startswith("image/jpeg") else "image/png")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def save_feedback(self):
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0 or length > 20_000:
            return self.send_json({"error": "Feedback too long"}, 413)
        try:
            body = json.loads(self.rfile.read(length))
            rating = int(body.get("rating", 0))
        except (json.JSONDecodeError, ValueError, TypeError, AttributeError, OverflowError):
            return self.send_json({"error": "Invalid feedback"}, 400)
        message = re.sub(r"[\x00-\x09\x0b-\x1f\x7f]", "", str(body.get("message") or "")).strip()[:3000]
        if not 1 <= rating <= 5 and not message:
            return self.send_json({"error": "Add a rating or a message"}, 400)
        entry = {
            "id": uuid.uuid4().hex[:12],
            "date": time.strftime("%Y-%m-%d %H:%M"),
            "rating": rating if 1 <= rating <= 5 else None,
            "category": clean(body.get("category"), 20),
            "feature": clean(body.get("feature"), 30),
            "message": message,
            "user": clean(body.get("user"), 60) or "Anonymous",
        }
        with lock:
            try:
                with open(FEEDBACK_FILE, encoding="utf-8") as f:
                    items = json.load(f)
            except (FileNotFoundError, json.JSONDecodeError):
                items = []
            items.insert(0, entry)
            tmp = FEEDBACK_FILE + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(items, f, ensure_ascii=False, indent=1)
            os.replace(tmp, FEEDBACK_FILE)
        return self.send_json({"ok": True}, 201)

    # ---------- POST /api/backup (this PC only) ----------
    def save_backup(self):
        if not self.local_only() or self.limited("backup"):
            return
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_BACKUP:
            return self.send_json({"error": "Backup too large"}, 413)
        try:
            data = json.loads(self.rfile.read(length))
        except (json.JSONDecodeError, ValueError):
            return self.send_json({"error": "Invalid backup"}, 400)
        if not isinstance(data, dict) or not isinstance(data.get("profile"), dict):
            return self.send_json({"error": "Invalid backup"}, 400)
        # never keep AI keys on disk
        for prov in ((data.get("settings") or {}).get("providers") or {}).values():
            if isinstance(prov, dict):
                prov["key"] = ""
        os.makedirs(BACKUP_DIR, exist_ok=True)
        name = time.strftime("backup-%Y%m%d-%H%M%S.json")
        with lock:
            tmp = os.path.join(BACKUP_DIR, name + ".tmp")
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False)
            os.replace(tmp, os.path.join(BACKUP_DIR, name))
            for old in list_backups()[KEEP_BACKUPS:]:
                try:
                    os.remove(os.path.join(BACKUP_DIR, old["name"]))
                except FileNotFoundError:
                    pass
        return self.send_json({"ok": True, "name": name}, 201)

    # ---------- POST /api/papers/<id>/report ----------
    def report_paper(self, paper_id):
        if self.limited("report"):
            return
        who = hashlib.sha256(f"{client_ip(self)}|{paper_id}".encode()).hexdigest()[:16]
        with lock:
            items = load_papers()
            item = next((i for i in items if i["id"] == paper_id), None)
            if not item:
                return self.send_json({"error": "not found"}, 404)
            reporters = item.setdefault("reporters", [])
            if who not in reporters:
                reporters.append(who)
            if len(reporters) >= REPORTS_TO_HIDE:
                item["hidden"] = True
            save_papers(items)
        return self.send_json({"ok": True, "hidden": bool(item.get("hidden"))})

    # ---------- POST /api/papers ----------
    def do_POST(self):
        if not self.host_ok() or not self.same_site_ok():
            return
        path = urlparse(self.path).path
        if path.startswith("/api/managed/"):
            if self.limited("llm"):
                return
            if community.managed(self, "POST", path):
                return
        if community.handle(self, "POST", path):
            return
        if path == "/api/feedback" and self.limited("feedback"):
            return
        if path == "/api/papers" and self.limited("paper"):
            return
        if path == "/api/backup":
            return self.save_backup()
        rm = re.fullmatch(r"/api/papers/([a-f0-9]{32})/report", path)
        if rm:
            return self.report_paper(rm.group(1))
        m = LLM_ROUTE.fullmatch(path)
        if m and m.group(2) == "chat/completions":
            try:
                length = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                length = 0
            if length <= 0:
                return self.send_json({"error": {"message": "Empty request"}}, 400)
            if length > MAX_LLM_BODY:
                return self.send_json({"error": {"message": "Request too large"}}, 413)
            body = self.rfile.read(length)
            try:
                payload = json.loads(body)
            except json.JSONDecodeError:
                return self.send_json({"error": {"message": "Invalid JSON"}}, 400)
            # Money safety: OpenRouter also sells paid models - only free ones (":free") may pass through TEXO.
            if m.group(1) == "openrouter":
                model = payload.get("model") if isinstance(payload, dict) else None
                if not isinstance(model, str) or not model.endswith(":free") or payload.get("models"):
                    return self.send_json({"error": {"message": "TEXO only allows free OpenRouter models (ending in :free)"}}, 403)
            if not isinstance(payload, dict) or not isinstance(payload.get("messages"), list):
                return self.send_json({"error": {"message": "Invalid request"}}, 400)
            safe = {"model": str(payload.get("model", ""))[:120], "max_tokens": min(int(payload.get("max_tokens") or 4096) if str(payload.get("max_tokens") or "4096").isdigit() else 4096, 8192),
                    "messages": [{"role": str(x.get("role", "user"))[:20], "content": str(x.get("content", ""))}
                                 for x in payload["messages"] if isinstance(x, dict)]}
            return self.proxy_llm(m.group(1), "chat/completions", json.dumps(safe).encode("utf-8"))
        if urlparse(self.path).path == "/api/feedback":
            return self.save_feedback()
        if urlparse(self.path).path != "/api/papers":
            return self.send_json({"error": "not found"}, 404)
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_BODY:
            return self.send_json({"error": "File too large (max 15 MB)"}, 413)
        try:
            body = json.loads(self.rfile.read(length))
            pdf = base64.b64decode(body.get("file", ""), validate=True)
        except (json.JSONDecodeError, binascii.Error, AttributeError, ValueError, TypeError):
            return self.send_json({"error": "Invalid upload"}, 400)
        if not pdf.startswith(b"%PDF") or len(pdf) > MAX_PDF:
            return self.send_json({"error": "Only PDF files up to 15 MB are allowed"}, 400)

        title = clean(body.get("title"))
        subject = clean(body.get("subject"))
        if not title or not subject:
            return self.send_json({"error": "Title and subject are required"}, 400)

        paper_id = uuid.uuid4().hex
        token = secrets.token_hex(16)
        with open(os.path.join(FILES_DIR, paper_id + ".pdf"), "wb") as f:
            f.write(pdf)
        item = {
            "id": paper_id,
            "title": title,
            "subject": subject,
            "college": clean(body.get("college")),
            "year": clean(body.get("year"), 4),
            "exam": clean(body.get("exam"), 40),
            "semester": clean(body.get("semester"), 2),
            "uploader": clean(body.get("uploader"), 60) or "Anonymous",
            "size": len(pdf),
            "date": time.strftime("%Y-%m-%d"),
            "token": token,
        }
        with lock:
            items = load_papers()
            items.insert(0, item)
            save_papers(items)
        # The delete token is returned ONLY to the uploader.
        return self.send_json(item, 201)

    # ---------- DELETE /api/papers/<id> ----------
    def do_PUT(self):                       # only the community sync route uses PUT
        if not self.host_ok() or not self.same_site_ok():
            return
        if not community.handle(self, "PUT", urlparse(self.path).path):
            self.send_json({"error": "not found"}, 404)

    def do_DELETE(self):
        if not self.host_ok() or not self.same_site_ok(need_json=False) or self.limited("delete"):
            return
        if community.handle(self, "DELETE", urlparse(self.path).path):
            return
        m = re.fullmatch(r"/api/papers/([a-f0-9]{32})", urlparse(self.path).path)
        if not m:
            return self.send_json({"error": "not found"}, 404)
        token = self.headers.get("X-Delete-Token", "")
        with lock:
            items = load_papers()
            item = next((i for i in items if i["id"] == m.group(1)), None)
            owner = bool(item) and bool(token) and secrets.compare_digest(item["token"].encode("utf-8"), token.encode("utf-8"))
            if not item or not (owner or self.admin_ok()):
                return self.send_json({"error": "forbidden"}, 403)
            items.remove(item)
            save_papers(items)
        try:
            os.remove(os.path.join(FILES_DIR, m.group(1) + ".pdf"))
        except FileNotFoundError:
            pass
        return self.send_json({"ok": True})


if __name__ == "__main__":
    host, port = BIND_HOST, PORT
    if host not in LOOPBACK and not os.environ.get("TEXO_HOSTNAMES"):
        raise SystemExit("Sharing on Wi-Fi needs this PC's address for safety checks, e.g. in PowerShell:\n"
                         '  $env:HOST="0.0.0.0"; $env:TEXO_HOSTNAMES="192.168.1.20"; python server.py')
    try:
        server = ThreadingHTTPServer((host, port), Handler)
    except OSError as err:
        raise SystemExit(f"Port {port} is busy or blocked ({err.strerror}).\n"
                         f'Try another port, e.g. in PowerShell:  $env:PORT="8800"; python server.py')
    print(f"TEXO is running ->  http://localhost:{port}")
    if host == "0.0.0.0":
        print(f"Shared on your network: other students can open http://<this-PC's-IP>:{port}")
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
