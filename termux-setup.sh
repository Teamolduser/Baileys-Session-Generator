#!/data/data/com.termux/files/usr/bin/bash
# Baileys Session Generator — Termux one-shot setup
# Run:  bash termux-setup.sh
set -e

echo "[*] Updating Termux packages..."
pkg update -y && pkg upgrade -y

echo "[*] Installing Node.js (current, >=24 required) + git..."
pkg install -y nodejs git

echo "[*] Activating Yarn 4 via corepack..."
npm install -g corepack
corepack enable
corepack prepare yarn@stable --activate

if [ ! -d Baileys-Session-Generator ]; then
  echo "[*] Cloning repo..."
  git clone https://github.com/Teamolduser/Baileys-Session-Generator
fi
cd Baileys-Session-Generator

[ -f .env ] || cp .env.example .env

echo "[*] Installing dependencies..."
yarn install

echo "[*] Enabling wake lock (background me server chalta rahega)..."
termux-wake-lock 2>/dev/null || true

echo
echo "[✓] Setup done. Edit .env (DATABASE_URL optional) and start with:"
echo "    cd Baileys-Session-Generator && termux-wake-lock && yarn start"
echo "    → http://localhost:8000"
