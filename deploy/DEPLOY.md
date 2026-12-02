# Deploying TEXO on an Oracle Cloud Always Free VM

You run these steps yourself on the VM (over SSH). Don't paste keys into chats.

1. **Create the VM**: Ubuntu, Always Free shape. Open ports 80 and 443 in the VCN security list, and allow SSH (22) only from your own IP if you can.
2. **Install**: `sudo apt update && sudo apt install -y python3 caddy`
3. **Create a user and folders**:
   `sudo useradd --system --home /opt/texo texo && sudo mkdir -p /opt/texo /etc/texo`
4. **Copy TEXO** (the `TEXO-Learning` folder from the zip) into `/opt/texo` (for example with `scp -r`), then `sudo chown -R texo:texo /opt/texo`.
5. **Secrets**: copy `deploy/texo.env.example` to `/etc/texo/texo.env`, fill in the domain, admin key and Groq key, then `sudo chmod 600 /etc/texo/texo.env`.
6. **Service**: `sudo cp /opt/texo/deploy/texo.service /etc/systemd/system/` then `sudo systemctl daemon-reload && sudo systemctl enable --now texo`.
7. **HTTPS**: put your domain in `/opt/texo/deploy/Caddyfile`, copy it to `/etc/caddy/Caddyfile`, then `sudo systemctl reload caddy`. Caddy gets the certificate automatically once DNS points to the server.
8. **Check**: open `https://your-domain` and sign in. Moderator tools: from your own PC use an SSH tunnel (`ssh -L 8765:127.0.0.1:8765 user@server`), then open `http://localhost:8765` there.
9. **Backups**: back up `/opt/texo/community` regularly (it holds accounts, posts and classes). Copy it off the server.

Important: the server computer must be the only one that can reach port 8765 directly. Caddy is the only public door.
