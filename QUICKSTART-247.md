# 24/7 in ~10 minutes — Hetzner Cloud (fast path for you)

You're already on Hetzner's network, so a Hetzner Cloud VPS is your quickest route. ~€4/month, 24/7.

## 1. Create the server (~3 min)
1. Go to https://console.hetzner.cloud/projects (sign in / create a free account).
2. New Project → Add Server:
   - **Location:** Falkenstein or Helsinki (closest to Pakistan with good routing)
   - **Image:** Ubuntu 22.04
   - **Type:** Shared vCPU → **CX22** (2 AMD vCPU, 4 GB RAM) ≈ €3.79/mo — plenty for the bot.
   - **SSH key:** add your public key (or use a password). SAVE the server IP + key.
3. Create. You'll get a public IP in seconds.

## 2. Upload the bot (from your PC)
On your PC, double-click **`make-deploy-zip.bat`** → creates `Desktop\task_ai-deploy.zip`.

Upload it with any of:
- **WinSCP/FileZilla** (free, GUI): host = server IP, user = `root`, your key/password → drag `task_ai-deploy.zip` into `/root/`.
- Or from PowerShell:
  ```powershell
  scp "$env:USERPROFILE\Desktop\task_ai-deploy.zip" root@SERVER_IP:/root/
  ```

## 3. Set up on the server (~2 min)
SSH in:
```bash
ssh root@SERVER_IP
```
Then:
```bash
apt-get update && apt-get install -y unzip
unzip task_ai-deploy.zip -d task_ai
cd task_ai
bash server-setup.sh
```
The script installs Docker, opens `.env` for you to set `JUGAAR_API_KEY` + `BOT_NUMBER=919999999999`, then builds and starts the bot.

## 4. Pair once
Watch the logs:
```bash
docker compose logs -f
```
- You'll see a **PAIRING CODE** → on your phone: WhatsApp Business → Linked Devices → Link a Device → "Link with phone number instead" → enter it.
- Or copy the QR down and scan: `docker cp wa-ai-agent:/app/data/qr.png ./qr.png` then download `qr.png`.

When logs show `CONNECTED as 919999999999:...` → **you're live 24/7.**

## 5. Stop the PC copy (IMPORTANT)
Two connected instances fight each other. On your PC:
```powershell
Get-Process node | Stop-Process -Force
```
Don't run `run-bot.bat` / `start.bat` anymore — the server handles everything.

## Daily commands (on the server)
```bash
docker compose logs -f          # live logs
docker compose restart          # restart
docker compose down             # stop
docker compose up -d            # start again
```

## Can't pay? Use Oracle Cloud free instead
See `deploy.md` (Option A) for the 100% free Oracle Cloud VM path. Same commands once the server exists.

---

## Troubleshooting
- **Permission denied (docker):** run `newgrp docker`, then `bash server-setup.sh` again.
- **Bot not replying:** `docker compose logs --tail=30` — look for `CONNECTED`. If it shows QR/pairing, re-pair.
- **`code 428` in logs:** another instance is connected (probably your PC). Stop the PC one.
- **Updating the bot later:** re-zip, re-upload, then on the server: `docker compose up -d --build`.
