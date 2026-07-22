#!/usr/bin/env bash
# Turnkey setup for the WhatsApp AI bot on any fresh Ubuntu/Debian VPS.
# Upload the project folder first (excluding node_modules), then run: bash server-setup.sh
set -e
cd "$(dirname "$0")"

echo "=============================================="
echo " WhatsApp AI bot — server setup"
echo "=============================================="

# 1) Docker + compose
if ! command -v docker >/dev/null 2>&1; then
  echo "-> installing Docker..."
  if [ "$(id -u)" = "0" ]; then
    apt-get update && apt-get install -y docker.io docker-compose-v2
  else
    sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2
    sudo usermod -aG docker "$USER" || true
    echo "-> added $USER to docker group. If you get permission errors, run: newgrp docker  (then re-run this script)"
  fi
fi

# 2) .env
if [ ! -f .env ]; then
  cp .env.example .env
  echo ""
  echo "-> created .env. EDIT it now and set:"
  echo "     JUGAAR_API_KEY=<your key>"
  echo "     BOT_NUMBER=919999999999"
  echo "     USE_PAIRING_CODE=true"
  nano .env
fi

# 3) Build and start (restarts automatically on crash + reboot)
echo "-> building and starting the bot..."
docker compose up -d --build

echo ""
echo "=============================================="
echo " Bot is running 24/7. Watch for the pairing code:"
echo "   docker compose logs -f"
echo "=============================================="
echo ""
docker compose logs --tail=30
