# Sharing TEXO with other students

TEXO runs on **your own computer** by default. This guide covers the two ways to let others use it, and what you must add before putting it on the open internet.

## Option 1 — your college Wi-Fi (easiest, safe)

1. Find your PC's address: in PowerShell run `ipconfig` and note the **IPv4 Address** (for example `192.168.1.20`).
2. Start TEXO so it accepts other devices **and** keeps its safety checks:
   ```powershell
   $env:HOST="0.0.0.0"; $env:TEXO_HOSTNAMES="192.168.1.20"; $env:TEXO_ADMIN_KEY="choose-a-long-secret"; python server.py
   ```
3. Classmates open `http://192.168.1.20:8765` in their browser.
4. Allow Python through the Windows Firewall when asked (private networks only).

Notes
- Everyone's study data stays in **their own** browser. Only question papers and feedback are shared.
- The AI keys each student adds stay in their own browser too.
- Automatic backups work **only on the PC running TEXO**, by design.
- This is plain `http`, so use it on a network you trust, not on public Wi-Fi.

## Moderating shared question papers

- Any student can press **Report** on a paper. After **3 different devices** report it, the paper is hidden from everyone.
- The owner of the server (you) can remove any paper. Delete a paper with your admin key:
  ```powershell
  curl.exe -X DELETE -H "X-Admin-Key: choose-a-long-secret" -H "Origin: http://localhost:8765" http://localhost:8765/api/papers/<paper-id>
  ```
  Paper ids are in `community/papers.json`.
- Read feedback in **Settings → Feedback inbox** using the same admin key.
- Only share papers you are allowed to share, and tell classmates not to upload files with personal details.

## Option 2 — the open internet (needs more work)

Do **not** just forward a port from your home router. Before TEXO is safe for the public internet you need:

| Need | Why | Typical solution |
|---|---|---|
| **HTTPS** | Without it, keys and the admin key travel in plain text | Put TEXO behind a reverse proxy such as Caddy or Nginx with a free Let's Encrypt certificate, or use a host that provides HTTPS |
| **Student accounts / logins** | Right now anyone can upload papers (limited per device) | Add sign-in (for example your college email) before allowing uploads |
| **A real host** | Your PC must stay on | A small cloud server or PaaS with a persistent disk for `community/` |
| **Proxy awareness** | Rate limits count per IP; behind a proxy every visitor looks like one IP | Pass the real client IP through the proxy and teach `server.py` to read it |
| **Content rules** | Public uploads need rules and a way to enforce them | A short upload policy, the Report button, and someone who checks reports |
| **Backups of `community/`** | Uploaded papers live in that folder | Scheduled copies of the folder |

If you want a public version, a good path is: Wi-Fi sharing first, then a small cloud host with HTTPS and logins once you know students use it.
