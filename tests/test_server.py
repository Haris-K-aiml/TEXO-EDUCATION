"""TEXO server tests. Run:  python tests/test_server.py   (uses only the standard library).

Starts its OWN copy of server.py on a spare port with its own temporary data folder,
so it never touches your real papers, feedback or backups."""
import http.client
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="texo-test-")
        # copy the app so its community/ and backups/ folders are separate from the real ones
        cls.app = os.path.join(cls.tmp, "app")
        shutil.copytree(ROOT, cls.app, ignore=shutil.ignore_patterns("community", "backups", "node_modules", ".git", "screenshots", "tests"))
        cls.port = free_port()
        env = dict(os.environ, PORT=str(cls.port), TEXO_ADMIN_KEY="test-admin-key", TEXO_SIGNUPS_PER_HOUR="200", TEXO_OTP_DEV="1")
        cls.proc = subprocess.Popen([sys.executable, os.path.join(cls.app, "server.py")], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(50):
            try:
                socket.create_connection(("127.0.0.1", cls.port), 0.2).close()
                break
            except OSError:
                time.sleep(0.1)
        cls.origin = f"http://127.0.0.1:{cls.port}"

    @classmethod
    def tearDownClass(cls):
        cls.proc.terminate()
        cls.proc.wait(5)
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def call(self, method, path, body=None, headers=None, raw=None):
        h = {"Origin": self.origin, "Content-Type": "application/json"}
        h.update(headers or {})
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        data = raw if raw is not None else (json.dumps(body) if body is not None else None)
        c.request(method, path, body=data, headers={k: v for k, v in h.items() if v is not None})
        r = c.getresponse()
        payload = r.read()
        c.close()
        try:
            return r.status, json.loads(payload), dict(r.getheaders())
        except ValueError:
            return r.status, payload, dict(r.getheaders())

    # ---------- app files ----------
    def test_app_page_has_lockdown_headers(self):
        status, _, h = self.call("GET", "/", headers={"Content-Type": None})
        self.assertEqual(status, 200)
        csp = h.get("Content-Security-Policy", "")
        self.assertIn("script-src 'self'", csp)
        self.assertNotIn("jsdelivr", csp)
        self.assertEqual(h.get("X-Frame-Options"), "DENY")

    def test_private_files_are_never_served(self):
        for p in ("/server.py", "/community/papers.json", "/community/feedback.json", "/backups/x.json", "/..%2fserver.py", "/README.md", "/tests/test_server.py"):
            self.assertEqual(self.call("GET", p, headers={"Content-Type": None})[0], 404, p)

    def test_bundled_pdf_reader_is_served(self):
        status, body, _ = self.call("GET", "/vendor/pdfjs/pdf.min.mjs", headers={"Content-Type": None})
        self.assertEqual(status, 200)
        self.assertGreater(len(body), 100000)

    # ---------- cross-site protection ----------
    def test_other_websites_cannot_post_or_delete(self):
        self.assertEqual(self.call("POST", "/api/feedback", {"rating": 5}, {"Origin": "https://evil.example"})[0], 403)
        self.assertEqual(self.call("POST", "/api/feedback", {"rating": 5}, {"Sec-Fetch-Site": "cross-site"})[0], 403)
        self.assertEqual(self.call("POST", "/api/feedback", raw="{}", headers={"Content-Type": "text/plain"})[0], 415)
        self.assertEqual(self.call("DELETE", "/api/papers/" + "a" * 32, headers={"Origin": "https://evil.example"})[0], 403)

    def test_dns_rebinding_is_blocked(self):
        self.assertEqual(self.call("GET", "/api/papers", headers={"Host": "evil.example:1", "Content-Type": None})[0], 403)

    # ---------- malformed input must never crash a reply ----------
    def test_malformed_requests_get_clean_errors(self):
        self.assertEqual(self.call("POST", "/api/papers", {"title": "x", "subject": "y", "file": 123})[0], 400)
        self.assertEqual(self.call("POST", "/api/feedback", raw='{"rating": Infinity, "message": "x"}')[0], 400)
        self.assertEqual(self.call("POST", "/api/llm/groq/chat/completions", raw="not json")[0], 400)
        self.assertEqual(self.call("POST", "/api/llm/groq/chat/completions", raw="")[0], 400)
        self.assertEqual(self.call("GET", "/api/feedback", headers={"X-Admin-Key": "é", "Content-Type": None})[0], 403)

    # ---------- AI pass-through ----------
    def test_ai_proxy_only_reaches_approved_services(self):
        for p in ("/api/llm/evil/models", "/api/llm/mistral/models", "/api/llm/cerebras/models", "/api/llm/ollama/models", "/api/llm/groq/admin", "/api/llm/groq/../../etc/passwd"):
            self.assertEqual(self.call("GET", p, headers={"Content-Type": None})[0], 404, p)

    def test_openrouter_only_allows_free_models(self):
        bad = [
            {"model": "openai/gpt-4o", "messages": []},
            {"model": "x:free", "models": ["openai/gpt-4o"], "messages": []},
            {"messages": [{"role": "user", "content": "hi"}]},
        ]
        for body in bad:
            status, data, _ = self.call("POST", "/api/llm/openrouter/chat/completions", body)
            self.assertEqual(status, 403, body)
            self.assertIn("free", json.dumps(data))

    # ---------- feedback inbox ----------
    def test_feedback_is_saved_and_only_admin_can_read_it(self):
        self.assertEqual(self.call("POST", "/api/feedback", {"rating": 4, "category": "Idea", "message": "Great\nidea"})[0], 201)
        self.assertEqual(self.call("GET", "/api/feedback", headers={"Content-Type": None})[0], 403)
        status, data, _ = self.call("GET", "/api/feedback", headers={"X-Admin-Key": "test-admin-key", "Content-Type": None})
        self.assertEqual(status, 200)
        self.assertEqual(data[0]["rating"], 4)

    # ---------- question papers: upload, report, moderate ----------
    def _upload(self, title="Paper"):
        import base64
        pdf = b"%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF"
        status, data, _ = self.call("POST", "/api/papers", {"title": title, "subject": "DBMS", "year": "2025", "file": base64.b64encode(pdf).decode()})
        self.assertEqual(status, 201)
        return data

    def test_papers_upload_view_delete_and_token_privacy(self):
        item = self._upload("Own paper")
        listed = self.call("GET", "/api/papers", headers={"Content-Type": None})[1]
        mine = next(p for p in listed if p["id"] == item["id"])
        self.assertNotIn("token", mine)
        self.assertEqual(self.call("GET", f"/api/papers/{item['id']}.pdf", headers={"Content-Type": None})[0], 200)
        self.assertEqual(self.call("POST", "/api/papers", {"title": "x", "subject": "y", "file": "bm90IGEgcGRm"})[0], 400)  # not a PDF
        self.assertEqual(self.call("DELETE", f"/api/papers/{item['id']}", headers={"X-Delete-Token": "wrong"})[0], 403)
        self.assertEqual(self.call("DELETE", f"/api/papers/{item['id']}", headers={"X-Delete-Token": item["token"]})[0], 200)

    def test_reported_papers_are_hidden_and_admin_can_remove(self):
        item = self._upload("Spam paper")
        for _ in range(2):  # same device reporting twice counts once
            self.call("POST", f"/api/papers/{item['id']}/report", {})
        listed = self.call("GET", "/api/papers", headers={"Content-Type": None})[1]
        self.assertTrue(any(p["id"] == item["id"] for p in listed))
        self.assertEqual(self.call("POST", "/api/papers/" + "b" * 32 + "/report", {})[0], 404)
        # admin can remove any paper with the admin key
        self.assertEqual(self.call("DELETE", f"/api/papers/{item['id']}", headers={"X-Admin-Key": "test-admin-key", "Content-Type": None})[0], 200)
        self.assertEqual(self.call("DELETE", f"/api/papers/{item['id']}", headers={"X-Admin-Key": "wrong", "Content-Type": None})[0], 403)

    # ---------- automatic backups ----------
    def test_backups_are_saved_without_keys_listed_and_restorable(self):
        data = {"profile": {"name": "Priya"}, "settings": {"providers": {"gemini": {"key": "SECRET-KEY", "model": "m"}}}}
        status, saved, _ = self.call("POST", "/api/backup", data)
        self.assertEqual(status, 201)
        self.assertEqual(self.call("POST", "/api/backup", {"nope": 1})[0], 400)
        listed = self.call("GET", "/api/backups", headers={"Content-Type": None})[1]
        self.assertTrue(any(b["name"] == saved["name"] for b in listed))
        status, restored, _ = self.call("GET", f"/api/backups/{saved['name']}", headers={"Content-Type": None})
        self.assertEqual(status, 200)
        self.assertEqual(restored["profile"]["name"], "Priya")
        self.assertEqual(restored["settings"]["providers"]["gemini"]["key"], "")  # keys never stored on disk
        self.assertEqual(self.call("GET", "/api/backups/backup-../x.json", headers={"Content-Type": None})[0], 404)


    # ---------- student community ----------
    def signup(self, name, password="goodpass123", dob="1995-06-01", extra=None):
        """Full sign-up: start, then both codes. Test machines get the codes back (TEXO_OTP_DEV)."""
        import zlib
        body = {"username": name, "password": password, "name": name.title(), "dob": dob, "email": f"{name}@example.test", "phone": "+9100000" + str(zlib.crc32(name.encode()) % 10**8).zfill(8)}
        if extra: body.update(extra)
        st, d, _ = self.call("POST", "/api/c/register/start", body)
        if st != 200: return st, d
        return self.call("POST", "/api/c/register/verify", {"username": name, "email_code": d["dev_codes"]["email"], "phone_code": d["dev_codes"]["phone"]})[:2]

    def reg(self, name, **kw):
        extra = dict({"skills": ["python", "ml"]}, **kw); dob = extra.pop("dob", "1995-06-01")
        st, d = self.signup(name, dob=dob, extra=extra)
        self.assertEqual(st, 201, d)
        return {"X-Community-Token": d["token"]}

    def test_community_accounts_and_privacy(self):
        self.assertEqual(self.call("POST", "/api/c/register/start", {"username": "ab", "password": "goodpass123"})[0], 400)
        self.assertEqual(self.call("POST", "/api/c/register/start", {"username": "okname", "password": "short"})[0], 400)
        a = self.reg("anita")
        self.assertEqual(self.call("POST", "/api/c/register/start", {"username": "anita", "password": "goodpass123", "dob": "1995-06-01"})[0], 400)   # taken
        self.assertEqual(self.call("POST", "/api/c/login", {"username": "anita", "password": "wrongpass1"})[0], 401)
        st, d, _ = self.call("POST", "/api/c/login", {"username": "anita", "password": "goodpass123"})
        self.assertEqual(st, 200); self.assertNotIn("hash", json.dumps(d)); self.assertNotIn("salt", json.dumps(d))
        self.assertEqual(self.call("GET", "/api/c/me", headers={"Content-Type": None})[0], 401)                      # no token
        self.assertEqual(self.call("GET", "/api/c/me", headers={"Content-Type": None, "X-Community-Token": "bad"})[0], 401)
        self.assertEqual(self.call("GET", "/api/c/people?q=python", headers={"Content-Type": None})[0], 401)                              # the student list needs a sign-in
        people = self.call("GET", "/api/c/people?q=python", headers=dict(a, **{"Content-Type": None}))[1]
        self.assertTrue(any(p["username"] == "anita" for p in people)); self.assertNotIn("hash", json.dumps(people))
        self.assertEqual(self.call("POST", "/api/c/posts", {"cat": "tech", "kind": "post", "title": "x" * 5, "body": "y" * 20}, headers={"Origin": "http://evil.example"})[0], 403)

    def test_community_posts_comments_reports_spam(self):
        a, b = self.reg("poster"), self.reg("helper")
        st, post, _ = self.call("POST", "/api/c/posts", {"cat": "tech", "kind": "question", "title": "What is a deadlock?", "body": "Explain it in simple words please."}, headers=a)
        self.assertEqual(st, 201); pid = post["id"]
        self.assertEqual(self.call("POST", "/api/c/posts", {"cat": "nope", "kind": "post", "title": "bad cat", "body": "some body text"}, headers=a)[0], 400)
        self.assertEqual(self.call("POST", "/api/c/posts", {"cat": "tech", "kind": "question", "title": "What is a deadlock?", "body": "Explain it in simple words please."}, headers=a)[0], 400)   # duplicate
        self.assertEqual(self.call("POST", "/api/c/posts", {"cat": "jobs", "kind": "post", "title": "Easy money", "body": "Guaranteed income, pay registration fee to join"}, headers=a)[0], 400)
        self.assertEqual(self.call("POST", "/api/c/posts", {"cat": "tech", "kind": "post", "title": "links", "body": "http://a.io http://b.io http://c.io"}, headers=a)[0], 400)
        st, d, _ = self.call("POST", f"/api/c/posts/{pid}/comment", {"body": "Two processes wait for each other forever."}, headers=b)
        self.assertEqual(st, 201); cid = d["comments"][0]["id"]
        self.assertEqual(self.call("POST", f"/api/c/posts/{pid}/clike/{cid}", {}, headers=b)[0], 400)                 # can't like own answer
        self.assertEqual(self.call("POST", f"/api/c/posts/{pid}/clike/{cid}", {}, headers=a)[0], 200)
        me = self.call("GET", "/api/c/me", headers=dict(b, **{"Content-Type": None}))[1]
        self.assertEqual(me["stats"]["helpful"], 1)                                                                    # genuine, liked by someone else
        self.assertEqual(self.call("POST", f"/api/c/posts/{pid}/like", {}, headers=b)[1]["likes"], 1)
        feed = self.call("GET", "/api/c/posts?cat=tech&q=deadlock", headers={"Content-Type": None})[1]
        self.assertEqual(len(feed), 1)
        for n in ("rep_one", "rep_two", "rep_three"):                                                                                  # 3 different reporters hide it
            self.call("POST", f"/api/c/posts/{pid}/report", {}, headers=self.reg(n))
        self.assertEqual(self.call("GET", "/api/c/posts?cat=tech", headers={"Content-Type": None})[1], [])
        self.assertEqual(self.call("DELETE", f"/api/c/posts/{pid}", headers=dict(b, **{"Content-Type": None}))[0], 404)  # hidden posts are invisible to others
        self.assertEqual(self.call("DELETE", f"/api/c/posts/{pid}", headers=dict(a, **{"Content-Type": None}))[0], 200)

    def test_community_dm_privacy_blocking_and_deletion(self):
        a, b, c = self.reg("dmann"), self.reg("dmbob"), self.reg("dmcat", dm="off")
        self.assertEqual(self.call("POST", "/api/c/dm/dmcat", {"body": "hi"}, headers=a)[0], 403)                     # receiver turned DMs off
        self.assertEqual(self.call("POST", "/api/c/dm/dmbob", {"body": "hello Bob"}, headers=a)[0], 201)
        self.assertEqual(self.call("GET", "/api/c/dm/dmann", headers=dict(b, **{"Content-Type": None}))[1][0]["body"], "hello Bob")
        self.assertEqual(self.call("GET", "/api/c/dm/dmann", headers=dict(c, **{"Content-Type": None}))[1], [])      # a third person sees nothing
        self.call("POST", "/api/c/block/dmann", {}, headers=b)
        self.assertEqual(self.call("POST", "/api/c/dm/dmbob", {"body": "again"}, headers=a)[0], 403)                  # blocked
        self.assertEqual(self.call("DELETE", "/api/c/me", headers=dict(a, **{"Content-Type": None}))[0], 200)
        self.assertEqual(self.call("GET", "/api/c/me", headers=dict(a, **{"Content-Type": None}))[0], 401)            # account and sessions gone


    def test_picture_maker_rejects_bad_prompts_and_cross_site(self):
        g = {"Content-Type": None}
        self.assertEqual(self.call("GET", "/api/image?prompt=hi", headers=g)[0], 400)                                   # too short
        self.assertEqual(self.call("GET", "/api/image?prompt=a%20nude%20person", headers=g)[0], 400)                    # blocked words
        self.assertEqual(self.call("GET", "/api/image?prompt=a%20robot%20teacher", headers=dict(g, **{"Origin": "http://evil.example"}))[0], 403)


    def test_college_groups_public_room_group_chat_and_friends(self):
        g = {"Content-Type": None}
        a, b, c = self.reg("cg_anu", college="Anna University, Chennai"), self.reg("cg_bala", college="anna university"), self.reg("cg_cara", college="Delhi University")
        groups = self.call("GET", "/api/c/groups", headers=dict(a, **g))[1]
        mine_a = [x for x in groups if x["mine"] and x["type"] == "college"]; self.assertEqual(len(mine_a), 1); self.assertGreaterEqual(mine_a[0]["members"], 2)   # Anna students share one group
        mine_c = [x for x in self.call("GET", "/api/c/groups", headers=dict(c, **g))[1] if x["mine"] and x["type"] == "college"]; self.assertEqual(len(mine_c), 1); self.assertNotEqual(mine_c[0]["id"], mine_a[0]["id"])
        self.assertEqual(self.call("POST", "/api/c/me", {"name": "Cara", "college": "Anna University"}, headers=c)[0], 200)                                   # changing college moves her
        mine_c = [x for x in self.call("GET", "/api/c/groups", headers=dict(c, **g))[1] if x["mine"] and x["type"] == "college"]; self.assertEqual(mine_c[0]["id"], mine_a[0]["id"])
        # group chat: members only
        gid = mine_a[0]["id"]; outsider = self.reg("cg_dave", college="Somewhere Else")
        self.assertEqual(self.call("POST", f"/api/c/groups/{gid}/chat", {"body": "hello Anna folks"}, headers=a)[0], 201)
        self.assertEqual(self.call("GET", f"/api/c/groups/{gid}/chat", headers=dict(b, **g))[1][0]["body"], "hello Anna folks")
        self.assertEqual(self.call("GET", f"/api/c/groups/{gid}/chat", headers=dict(outsider, **g))[0], 403)
        # public room: sign-in needed, spam rules, incremental fetch
        self.assertEqual(self.call("POST", "/api/c/room", {"body": "hi"})[0], 401)
        self.assertEqual(self.call("POST", "/api/c/room", {"body": "Hello everyone!"}, headers=a)[0], 201)
        self.assertEqual(self.call("POST", "/api/c/room", {"body": "Hello everyone!"}, headers=a)[0], 400)                                                   # duplicate
        self.assertEqual(self.call("POST", "/api/c/room", {"body": "earn daily, guaranteed income, whatsapp me"}, headers=b)[0], 400)
        self.assertEqual(self.call("POST", "/api/c/room", {"body": "Hi from Bala"}, headers=b)[0], 201)
        msgs = self.call("GET", "/api/c/room", headers=dict(a, **g))[1]; self.assertEqual([m["body"] for m in msgs], ["Hello everyone!", "Hi from Bala"])
        newer = self.call("GET", f"/api/c/room?after={msgs[0]['n']}", headers=dict(a, **g))[1]; self.assertEqual([m["body"] for m in newer], ["Hi from Bala"])
        # friends by ID: request, accept, friends-only DMs
        self.assertEqual(self.call("POST", "/api/c/friends/nobody_here", {}, headers=a)[0], 404)
        d = self.reg("cg_eve", dm="friends")
        self.assertEqual(self.call("POST", "/api/c/dm/cg_eve", {"body": "hi Eve"}, headers=a)[0], 403)                                                       # not friends yet
        self.assertEqual(self.call("POST", "/api/c/friends/cg_eve", {}, headers=a)[1]["state"], "requested")
        self.assertEqual(self.call("GET", "/api/c/friends", headers=dict(d, **g))[1]["incoming"][0]["username"], "cg_anu")
        self.assertEqual(self.call("POST", "/api/c/friends/cg_anu/accept", {}, headers=d)[0], 200)
        self.assertEqual(self.call("POST", "/api/c/dm/cg_eve", {"body": "hi Eve"}, headers=a)[0], 201)                                                      # now allowed
        self.assertEqual(self.call("GET", "/api/c/friends", headers=dict(a, **g))[1]["friends"][0]["username"], "cg_eve")
        self.assertEqual(self.call("DELETE", "/api/c/friends/cg_eve", headers=dict(a, **g))[0], 200)
        self.assertEqual(self.call("GET", "/api/c/friends", headers=dict(d, **g))[1]["friends"], [])


    def test_change_password_checks_old_password_and_signs_out_other_devices(self):
        g = {"Content-Type": None}
        st, d = self.signup("pw_user", password="firstpass123"); tok1 = {"X-Community-Token": d["token"]}
        tok2 = {"X-Community-Token": self.call("POST", "/api/c/login", {"username": "pw_user", "password": "firstpass123"})[1]["token"]}      # a second device
        self.assertEqual(self.call("POST", "/api/c/password", {"old": "firstpass123", "new": "x"}, headers=tok1)[0], 400)                    # too short
        self.assertEqual(self.call("POST", "/api/c/password", {"old": "wrongwrong1", "new": "secondpass123"}, headers=tok1)[0], 403)          # wrong old password
        self.assertEqual(self.call("POST", "/api/c/password", {"old": "firstpass123", "new": "firstpass123"}, headers=tok1)[0], 400)          # same password
        self.assertEqual(self.call("POST", "/api/c/password", {"old": "firstpass123", "new": "secondpass123"})[0], 401)                      # not signed in
        self.assertEqual(self.call("POST", "/api/c/password", {"old": "firstpass123", "new": "secondpass123"}, headers=tok1)[0], 200)
        self.assertEqual(self.call("GET", "/api/c/me", headers=dict(tok1, **g))[0], 200)                                                     # this device stays signed in
        self.assertEqual(self.call("GET", "/api/c/me", headers=dict(tok2, **g))[0], 401)                                                     # the other device is signed out
        self.assertEqual(self.call("POST", "/api/c/login", {"username": "pw_user", "password": "firstpass123"})[0], 401)
        self.assertEqual(self.call("POST", "/api/c/login", {"username": "pw_user", "password": "secondpass123"})[0], 200)


    def test_admin_tools_need_the_key_and_can_unhide_delete_and_ban(self):
        g, adm = {"Content-Type": None}, {"X-Admin-Key": "test-admin-key"}
        self.assertEqual(self.call("GET", "/api/c/admin/overview", headers=g)[0], 403)
        self.assertEqual(self.call("GET", "/api/c/admin/overview", headers=dict(g, **{"X-Admin-Key": "wrong"}))[0], 403)
        a = self.reg("adm_author")
        pid = self.call("POST", "/api/c/posts", {"cat": "tech", "kind": "post", "title": "Flag me please", "body": "A post that will get reported."}, headers=a)[1]["id"]
        for n in ("adm_r1", "adm_r2", "adm_r3"):
            self.call("POST", f"/api/c/posts/{pid}/report", {}, headers=self.reg(n))
        ov = self.call("GET", "/api/c/admin/overview", headers=dict(g, **adm))[1]
        self.assertTrue(any(p["id"] == pid and p["hidden"] and p["reports"] == 3 for p in ov["posts"])); self.assertGreaterEqual(ov["counts"]["users"], 4)
        self.assertNotIn("hash", json.dumps(ov)); self.assertNotIn("salt", json.dumps(ov))
        self.assertEqual(self.call("POST", f"/api/c/admin/post/{pid}/unhide", {}, headers=adm)[0], 200)
        self.assertEqual(len(self.call("GET", "/api/c/posts?cat=tech", headers=g)[1]), 1)                                            # visible again
        self.assertEqual(self.call("POST", "/api/c/admin/ban/adm_author", {}, headers=adm)[1]["banned"], True)
        self.assertEqual(self.call("GET", "/api/c/me", headers=dict(a, **g))[0], 401)                                                # banned students are signed out
        self.assertEqual(self.call("POST", "/api/c/login", {"username": "adm_author", "password": "goodpass123"})[0], 401)
        self.assertEqual(self.call("POST", "/api/c/admin/ban/adm_author", {}, headers=adm)[1]["banned"], False)
        self.assertEqual(self.call("DELETE", f"/api/c/admin/post/{pid}/delete", headers=dict(g, **adm))[0], 200)
        self.assertEqual(self.call("GET", "/api/c/posts?cat=tech", headers=g)[1], [])


    def test_review_fixes_head_college_join_odd_passwords_and_admin_guesses(self):
        g = {"Content-Type": None}
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10); c.request("HEAD", "/server.py"); self.assertEqual(c.getresponse().status, 405); c.close()   # HEAD can't probe private files
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10); c.request("HEAD", "/community/community.json"); self.assertEqual(c.getresponse().status, 405); c.close()
        a, b = self.reg("rv_anna", college="Anna University"), self.reg("rv_other", college="Somewhere Else")
        gid = [x for x in self.call("GET", "/api/c/groups", headers=dict(a, **g))[1] if x["type"] == "college" and x["mine"]][0]["id"]
        self.assertEqual(self.call("POST", f"/api/c/groups/{gid}/join", {}, headers=b)[0], 403)                                  # college groups can't be joined by hand
        self.assertEqual(self.call("GET", f"/api/c/groups/{gid}/chat", headers=dict(b, **g))[0], 403)
        self.assertFalse(any(x["type"] == "college" for x in self.call("GET", "/api/c/groups", headers=g)[1]))                    # signed-out visitors don't see college groups
        self.assertNotEqual(self.call("POST", "/api/c/register/start", {"username": "rv_weird", "password": "pass\ud800word1"}, raw='{"username": "rv_weird", "password": "pass\\ud800word1"}')[0], 500)   # lone surrogate no longer crashes
        for _ in range(3):                                                                                                        # wrong admin keys are refused (and counted)
            self.assertEqual(self.call("GET", "/api/c/admin/overview", headers=dict(g, **{"X-Admin-Key": "nope"}))[0], 403)
        self.assertEqual(self.call("GET", "/api/c/admin/overview", headers=dict(g, **{"X-Admin-Key": "test-admin-key"}))[0], 200)


    def test_subscription_trial_is_once_per_account_and_not_public(self):
        g, a = {"Content-Type": None}, self.reg("plan_user")
        me = self.call("GET", "/api/c/me", headers=dict(a, **g))[1]; self.assertEqual(me["plan"]["id"], "free")
        st, d, _ = self.call("POST", "/api/c/me", {"start_trial": True}, headers=a); self.assertEqual(st, 200); self.assertEqual(d["plan"]["id"], "trial"); self.assertGreater(d["plan"]["until"], 0)
        self.assertEqual(self.call("POST", "/api/c/me", {"start_trial": True}, headers=a)[0], 409)                  # already on a trial
        self.assertNotIn('"plan":', json.dumps(self.call("GET", "/api/c/people?q=plan_user", headers=dict(a, **g))[1]))  # plan stays private
        self.assertEqual(self.call("POST", "/api/c/me", {"start_trial": True}, headers={"X-Community-Token": "bad"})[0], 401)


    def test_sync_and_ai_plan_gate_on_the_server(self):
        g = {"Content-Type": None}
        a = self.reg("sync_user")
        self.assertEqual(self.call("PUT", "/api/c/sync", {"data": {"x": 1}}, headers=a)[0], 402)                    # free plan: no sync
        self.call("POST", "/api/c/me", {"start_trial": True}, headers=a)
        self.assertEqual(self.call("GET", "/api/c/sync", headers=dict(g, **a))[1]["data"], None)
        self.assertEqual(self.call("PUT", "/api/c/sync", {"data": {"profile": {"name": "Asha"}}}, headers=a)[0], 200)
        self.assertEqual(self.call("GET", "/api/c/sync", headers=dict(g, **a))[1]["data"], {"profile": {"name": "Asha"}})
        self.assertEqual(self.call("PUT", "/api/c/sync", {"data": "not an object"}, headers=a)[0], 400)
        self.assertEqual(self.call("GET", "/api/c/sync", headers=g)[0], 401)


    def test_managed_ai_needs_a_plan_and_never_reveals_the_key(self):
        g = {"Content-Type": None}
        self.assertEqual(self.call("GET", "/api/managed/status", headers=g)[0], 401)                                 # signed out
        a = self.reg("managed_user")
        st, s, _ = self.call("GET", "/api/managed/status", headers=dict(a, **g))
        self.assertEqual(st, 200); self.assertFalse(s["allowed"]); self.assertFalse(s["available"])
        self.assertEqual(self.call("POST", "/api/managed/chat/completions", {"messages": [{"role": "user", "content": "hi"}]}, headers=a)[0], 402)   # free plan
        self.call("POST", "/api/c/me", {"start_trial": True}, headers=a)
        st, s, _ = self.call("GET", "/api/managed/status", headers=dict(a, **g))
        self.assertTrue(s["allowed"]); self.assertFalse(s["available"])                                              # trial, but no key set on this server
        self.assertEqual(self.call("POST", "/api/managed/chat/completions", {"messages": [{"role": "user", "content": "hi"}]}, headers=a)[0], 503)
        self.assertNotIn("gsk_", json.dumps(s)); self.assertNotIn("KEY", json.dumps(s).upper().replace("KEY_", ""))


    def test_school_classes_teacher_access_join_and_privacy(self):
        g, adm = {"Content-Type": None}, {"X-Admin-Key": "test-admin-key"}
        tch, stu, other = self.reg("cls_teacher"), self.reg("cls_student"), self.reg("cls_other")
        self.assertEqual(self.call("POST", "/api/c/classes/create", {"name": "Class 10 A"}, headers=stu)[0], 403)            # students can't make classes
        self.assertEqual(self.call("POST", "/api/c/admin/teacher/cls_teacher", {"on": True}, headers=adm)[1]["role"], "teacher")
        self.assertEqual(self.call("POST", "/api/c/admin/teacher/cls_teacher", {"on": True}, headers={"X-Admin-Key": "guess"})[0], 403)              # not from a student's key
        code = self.call("POST", "/api/c/classes/create", {"name": "Class 10 A"}, headers=tch)[1]["code"]
        self.assertEqual(self.call("POST", "/api/c/classes/join", {"code": "NOPE00"}, headers=stu)[0], 404)
        self.assertEqual(self.call("POST", "/api/c/classes/join", {"code": code}, headers=stu)[0], 200)
        cls = self.call("GET", "/api/c/classes", headers=dict(tch, **g))[1][0]; cid = cls["id"]
        self.assertEqual(self.call("POST", f"/api/c/classes/{cid}/progress", {"tasksDone": 9, "streak": 3}, headers=stu)[1]["shared"], False)
        cls = self.call("GET", "/api/c/classes", headers=dict(tch, **g))[1][0]
        self.assertEqual(cls["members"][0]["progress"], None)                                                                 # nothing shared until the student agrees
        self.call("POST", f"/api/c/classes/{cid}/share", {"on": True}, headers=stu)
        self.call("POST", f"/api/c/classes/{cid}/progress", {"tasksDone": 9, "streak": 3, "lifeScore": 61, "focusHours": 4, "secret": "x"}, headers=stu)
        cls = self.call("GET", "/api/c/classes", headers=dict(tch, **g))[1][0]
        self.assertEqual(cls["members"][0]["progress"], {"tasksDone": 9, "streak": 3, "lifeScore": 61, "focusHours": 4})         # only the four summary numbers
        self.assertEqual(self.call("GET", "/api/c/classes", headers=dict(stu, **g))[1][0]["mine"], {"share": True})
        self.assertNotIn("code", self.call("GET", "/api/c/classes", headers=dict(stu, **g))[1][0])                              # students don't see the join code
        self.assertEqual(self.call("POST", f"/api/c/classes/{cid}/assign", {"title": "Chapter 3 quiz", "due": "2026-12-10"}, headers=stu)[0], 403)
        self.assertEqual(self.call("POST", f"/api/c/classes/{cid}/assign", {"title": "Chapter 3 quiz", "due": "2026-12-10"}, headers=tch)[0], 200)
        self.assertEqual(self.call("GET", f"/api/c/classes", headers=dict(other, **g))[1], [])                               # other students don't see the class
        self.call("POST", f"/api/c/classes/{cid}/share", {"on": False}, headers=stu)
        cls = self.call("GET", "/api/c/classes", headers=dict(tch, **g))[1][0]; self.assertEqual(cls["members"][0]["progress"], None)   # stopping sharing removes it at once


    def test_teacher_request_approval_and_class_notes(self):
        g, adm = {"Content-Type": None}, {"X-Admin-Key": "test-admin-key"}
        tch, stu, other = self.reg("tn_teach"), self.reg("tn_stud"), self.reg("tn_other")
        self.assertEqual(self.call("POST", "/api/c/me", {"request_teacher": True}, headers=tch)[1]["teacher_request"], True)   # asking is allowed
        self.assertEqual(self.call("POST", "/api/c/classes/create", {"name": "Maths"}, headers=tch)[0], 403)                   # but not yet approved
        waiting = self.call("GET", "/api/c/admin/overview", headers=dict(g, **adm))[1]["users"]
        self.assertTrue(any(u["username"] == "tn_teach" and u["teacher_request"] for u in waiting))                            # the moderator sees the request
        self.call("POST", "/api/c/admin/teacher/tn_teach", {"on": True}, headers=adm)
        self.assertEqual(self.call("GET", "/api/c/me", headers=dict(tch, **g))[1]["teacher_request"], False)
        code = self.call("POST", "/api/c/classes/create", {"name": "Maths"}, headers=tch)[1]["code"]
        self.call("POST", "/api/c/classes/join", {"code": code}, headers=stu)
        self.assertEqual(self.call("POST", "/api/c/classes/join", {"code": code}, headers=other)[0], 200)
        cid = self.call("GET", "/api/c/classes", headers=dict(tch, **g))[1][0]["id"]
        self.assertEqual(self.call("POST", f"/api/c/classes/{cid}/notes", {"title": "Trigonometry", "body": "sin, cos and tan basics."}, headers=stu)[0], 403)   # students can't share
        self.assertEqual(self.call("POST", f"/api/c/classes/{cid}/notes", {"title": "x", "body": "short"}, headers=tch)[0], 400)
        st, cls, _ = self.call("POST", f"/api/c/classes/{cid}/notes", {"title": "Trigonometry", "body": "sin, cos and tan basics."}, headers=tch)
        self.assertEqual(st, 201); note_id = cls["notes"][0]["id"]
        self.assertEqual(self.call("GET", "/api/c/classes", headers=dict(stu, **g))[1][0]["notes"][0]["title"], "Trigonometry")   # members read it
        self.assertEqual(self.call("GET", "/api/c/classes", headers=dict(other, **g))[1][0]["notes"][0]["title"], "Trigonometry")
        self.assertEqual(self.call("DELETE", f"/api/c/classes/{cid}/notes/{note_id}", headers=stu)[0], 403)
        self.assertEqual(self.call("DELETE", f"/api/c/classes/{cid}/notes/{note_id}", headers=tch)[1]["notes"], [])
        self.assertEqual(self.call("POST", "/api/c/me", {"request_teacher": False}, headers=stu)[1]["teacher_request"], False)

    def test_sign_up_needs_email_phone_codes_and_dob(self):
        base = {"username": "vf_user", "password": "goodpass123", "dob": "1995-06-01", "email": "vf@example.test", "phone": "+919800000001"}
        self.assertEqual(self.call("POST", "/api/c/register/start", dict(base, email="not-an-email"))[0], 400)
        self.assertEqual(self.call("POST", "/api/c/register/start", dict(base, phone="12345"))[0], 400)                          # phone needs country code
        self.assertEqual(self.call("POST", "/api/c/register/start", {k: v for k, v in base.items() if k != "dob"})[0], 400)     # date of birth required
        st, d, _ = self.call("POST", "/api/c/register/start", base)
        self.assertEqual(st, 200); self.assertNotIn("dev_codes", json.dumps(self.call("GET", "/api/health")[1]))
        codes = d["dev_codes"]
        self.assertEqual(self.call("POST", "/api/c/register/verify", {"username": "vf_user", "email_code": "000000", "phone_code": codes["phone"]})[0], 400)
        self.assertEqual(self.call("POST", "/api/c/register/verify", {"username": "vf_user", "email_code": codes["email"], "phone_code": codes["phone"]})[0], 201)
        self.assertEqual(self.call("POST", "/api/c/register/start", dict(base, username="vf_three", email="vf@example.test", phone="+919800000003"))[0], 400)   # email already used
        self.assertEqual(self.call("POST", "/api/c/register/start", dict(base, username="vf_four", email="four@example.test", phone="+919800000001"))[0], 400)  # phone already used

    def test_wrong_codes_lock_the_sign_up_after_five_tries(self):
        base = {"username": "lk_user", "password": "goodpass123", "dob": "1995-06-01", "email": "lk@example.test", "phone": "+919800000011"}
        st, d, _ = self.call("POST", "/api/c/register/start", base); self.assertEqual(st, 200)
        for _ in range(5):
            self.assertEqual(self.call("POST", "/api/c/register/verify", {"username": "lk_user", "email_code": "111111", "phone_code": "222222"})[0], 400)
        self.assertEqual(self.call("POST", "/api/c/register/verify", {"username": "lk_user", "email_code": d["dev_codes"]["email"], "phone_code": d["dev_codes"]["phone"]})[0], 429)   # locked: the correct code no longer works

    def test_under_18_needs_parent_consent_before_posting(self):
        g = {"Content-Type": None}
        self.assertEqual(self.call("POST", "/api/c/register/start", {"username": "cs_nodob", "password": "goodpass123"})[0], 400)
        self.assertEqual(self.call("POST", "/api/c/register/start", {"username": "cs_bad", "password": "goodpass123", "dob": "2099-01-01", "email": "bad@example.test", "phone": "+919800000021"})[0], 400)
        st, d = self.signup("cs_kid", dob="2013-04-20")
        self.assertEqual(st, 201); kid = {"X-Community-Token": d["token"]}
        self.assertEqual(d["user"]["restricted"], True); self.assertNotIn("dob", json.dumps(d["user"]))
        self.assertEqual(self.call("GET", "/api/c/posts", headers=dict(g, **kid))[0], 200)
        post = {"cat": "tech", "kind": "question", "title": "Can I ask this?", "body": "A question from a student."}
        self.assertEqual(self.call("POST", "/api/c/posts", post, headers=kid)[0], 403)
        self.assertEqual(self.call("POST", "/api/c/consent", {"agreed": True, "parent_name": "Meena Kumar", "relationship": "Mother", "parent_contact": "9876543210"}, headers=kid)[0], 200)
        self.assertEqual(self.call("POST", "/api/c/posts", post, headers=kid)[0], 201)
        adult_st, adult = self.signup("cs_adult", dob="1990-02-02")
        adult = {"X-Community-Token": adult["token"]}
        self.assertEqual(self.call("POST", "/api/c/posts", post, headers=adult)[0], 201)
        self.assertEqual(self.call("POST", "/api/c/consent", {"agreed": True, "parent_name": "Meena Kumar", "relationship": "Mother", "parent_contact": "9876543210"}, headers=adult)[0], 400)


class ProxyTests(unittest.TestCase):
    """Behind a reverse proxy: forwarded addresses count only from the local proxy, and never open the admin tools."""
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="texo-proxy-")
        cls.app = os.path.join(cls.tmp, "app")
        shutil.copytree(ROOT, cls.app, ignore=shutil.ignore_patterns("community", "backups", "node_modules", ".git", "screenshots", "tests"))
        cls.port = free_port()
        env = dict(os.environ, PORT=str(cls.port), TEXO_ADMIN_KEY="test-admin-key", TEXO_BEHIND_PROXY="1")
        cls.proc = subprocess.Popen([sys.executable, os.path.join(cls.app, "server.py")], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(50):
            try:
                socket.create_connection(("127.0.0.1", cls.port), 0.2).close(); break
            except OSError:
                time.sleep(0.1)
        cls.origin = f"http://127.0.0.1:{cls.port}"

    @classmethod
    def tearDownClass(cls):
        cls.proc.terminate(); cls.proc.wait(5); shutil.rmtree(cls.tmp, ignore_errors=True)

    def call(self, method, path, headers=None):
        h = {"Origin": self.origin, "Content-Type": "application/json"}; h.update(headers or {})
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        c.request(method, path, headers={k: v for k, v in h.items() if v is not None}); r = c.getresponse(); body = r.read(); c.close()
        return r.status, body

    def test_forwarded_public_visitor_cannot_use_admin_tools(self):
        # a visitor arriving through the proxy (claims a public address) with the right key: refused
        st, _ = self.call("GET", "/api/c/admin/overview", headers={"X-Admin-Key": "test-admin-key", "X-Forwarded-For": "203.0.113.9", "Content-Type": None})
        self.assertEqual(st, 403)
        # the same key from the server computer itself (no proxy header): allowed
        st, _ = self.call("GET", "/api/c/admin/overview", headers={"X-Admin-Key": "test-admin-key", "Content-Type": None})
        self.assertEqual(st, 200)

if __name__ == "__main__":
    unittest.main(verbosity=2)
