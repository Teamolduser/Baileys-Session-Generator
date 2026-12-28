# Termux (Android) Setup

Phone pe hi server chalao — one-shot script ya manual steps.

## One-shot script

```bash
pkg install -y curl bash && curl -fsSL https://raw.githubusercontent.com/Teamolduser/Baileys-Session-Generator/master/termux-setup.sh -o termux-setup.sh && bash termux-setup.sh
```

Script kya karta hai: packages update → Node.js (>=24) + git install → Yarn 4 activate → repo clone → `.env` banao → `yarn install` → wake lock.

## Manual steps

```bash
pkg update -y && pkg upgrade -y
pkg install -y nodejs git
npm install -g corepack && corepack enable && corepack prepare yarn@stable --activate
git clone https://github.com/Teamolduser/Baileys-Session-Generator
cd Baileys-Session-Generator
cp .env.example .env        # DATABASE_URL optional — bina DB bhi chalta hai (auth_info/auth.json)
yarn install
termux-wake-lock            # Android ko server sone se roko
yarn start                  # → http://localhost:8000
```

Browser me `http://localhost:8000` kholo — Pair Code ya QR se link karo, Session ID aapke WhatsApp Saved Messages me aa jayega.

## Tips

- **`termux-wake-lock` zaroor lagao** — warna Android kuch minutes me process kill kar deta hai
- Termux ko **battery optimization se exempt** karo (Settings → Battery → Unrestricted) — long-running socket ke liye
- **`nodejs` install karo, `nodejs-lts` nahi** — khichdi ko Node >= 24 chahiye, LTS abhi 22 pe hai
- Phone restart ke baad: `cd Baileys-Session-Generator && termux-wake-lock && yarn start`
- Sessions locally `auth_info/` me save hote hain; Termux data clear kiya to session gaya — `DATABASE_URL` (Supabase) use karo to safe rahega
