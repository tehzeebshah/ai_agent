# Make the bot run 24/7 (even when your PC is off)

A shut-down PC can't reply to anything — so for true 24/7, the bot must run on an **always-on cloud server**. This guide deploys it in ~10 minutes. Pick ONE option below.

After the cloud bot is linked, **stop the bot on your PC** (only ONE instance can stay connected to your WhatsApp at a time).

---

## OPTION A — Oracle Cloud (FREE forever, 24/7) — recommended if you don't want to pay
Oracle has an "Always Free" ARM VM (4 CPU / 24 GB RAM) that is genuinely free for life and runs 24/7.

1. Sign up at https://www.oracle.com/cloud/free/ (needs a card for verification, but won't be charged for the free tier).
2. Create a compute instance:
   - Image: **Canonical Ubuntu 22.04**
   - Shape: **VM.Standard.A1.Flex** (ARM, free) — set 4 OCPUs, 24 GB
   - Save the SSH key it gives you
   - Allow ports: open the default SSH (22). (No other ports needed — the bot has no web UI.)
3. SSH in:
   ```bash
   ssh -i <your-key>.key ubuntu@<your-instance-public-ip>
   ```
4. Install Docker:
   ```bash
   sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2
   sudo usermod -aG docker $USER
   exit
   # reconnect (so the group change takes effect)
   ssh -i <your-key>.key ubuntu@<your-instance-public-ip>
   ```
5. Get the code on the server — easiest via GitHub (see "Push to GitHub" below), then:
   ```bash
   git clone https://github.com/<you>/task_ai.git
   cd task_ai
   ```
6. Configure and start (next section).

> Note: ARM VM → the `libsignal`/`whatsapp-rust-bridge` npm packages ship ARM64 prebuilt binaries, so they install cleanly.

---

## OPTION B — DigitalOcean droplet ($4/month, easiest setup)
1. Create a droplet at https://cloud.digitalocean.com/droplets/new
   - Region: closest to Pakistan (e.g. Bangalore / Singapore / Frankfurt)
   - Image: **Ubuntu 22.04 (LTS) x64**
   - Plan: **Basic · Shared CPU · $4/mo (512 MB or 1 GB RAM)**
   - Authentication: SSH key (recommended) or password
2. SSH in:
   ```bash
   ssh root@<droplet-ip>
   ```
3. Install Docker:
   ```bash
   apt-get update && apt-get install -y docker.io docker-compose-v2
   ```
4. Get the code (GitHub clone — see below), then `cd task_ai`.

---

## Configure & launch (both options)
In the project folder on the server:
```bash
cp .env.example .env
nano .env       # set JUGAAR_API_KEY and BOT_NUMBER=919999999999, USE_PAIRING_CODE=true
```
Then build and run 24/7:
```bash
docker compose up -d --build
```
That's it. The container restarts automatically on crash AND on server reboot (`restart: unless-stopped`).

### Pair the server with your WhatsApp (once)
Watch the logs to get the pairing code or QR:
```bash
docker compose logs -f
```
You'll see either:
- `PAIRING CODE` → on your phone: WhatsApp Business → Linked Devices → Link a Device → "Link with phone number instead" → enter the code, OR
- `QR refreshed -> ...data/qr.png` → copy the file down and scan it:
  ```bash
  docker cp wa-ai-agent:/app/data/qr.png ./qr.png
  ```
  then download `qr.png` to your phone/PC and scan.

When the logs show `CONNECTED as 919999999999:...`, you're live 24/7.

### CRITICAL: stop the bot on your PC
Two connected instances fight each other (you'll see `code 428`). On your PC, end any running bot:
```powershell
Get-Process node | Stop-Process -Force
```
and don't launch `start.bat` / `run-bot.bat` anymore — the server handles everything now.

### Useful server commands
```bash
docker compose logs -f          # live logs
docker compose restart          # restart
docker compose down             # stop
docker compose up -d            # start again
```

---

## Push to GitHub (needed to get the code onto the server)
On your PC, in the project folder:
```powershell
cd C:\Users\Hp\Desktop\task_ai
git init
# create a private repo on github.com first, then:
git remote add origin https://github.com/<you>/task_ai.git
git add .
git commit -m "wa ai agent"
git branch -M main
git push -u origin main
```
IMPORTANT: a `.gitignore` is already in the project so your `.env` (API key) and `data/auth_state` (session) will NOT be uploaded.

---

## Keep your PC version as a backup (optional)
If you want, keep the bot running on your PC ONLY when the cloud one is down. But never run both at the same time. To auto-run on your PC (only when it's on), double-click `install-autostart.bat` once — the bot will start at login and self-heal.

---

## Quick health check (anytime)
From the server:
```bash
docker compose logs --tail=20
```
Look for `CONNECTED as 919999999999:...`. If you see it, the bot is replying 24/7.
