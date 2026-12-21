# Vercel Deploy (serverless, experimental)

**Dhyan do:** Vercel Dockerfile se deploy **nahi** karta — Vercel serverless hai, container nahi chalta. Isliye ye **serverless functions** version hai: `api/` folder ke functions + `vercel.json` (rewrites).

`vercel.json` `/pair`, `/qr`, `/health` ko Vercel functions pe rewrite karta hai — to UI (`public/index.html`) bina badle hi kaam karta hai.

## Deploy steps

1. [vercel.com](https://vercel.com) → **Add New → Project** → ye GitHub repo import karo (Framework Preset: **Other**)
2. **Settings → Environment Variables** me `DATABASE_URL` add karo (Postgres/Supabase connection string)
   - Ya har request me body/query me `databaseUrl` bhi bhej sakte ho (multi-adapter auth state support hai)
3. **Deploy** — bas. `/health` → `{ok:true}`, `/pair`, `/qr` sab chalenge

## Endpoints (Vercel pe)

| URL | Kya hai |
|---|---|
| `/` | UI (static, `public/` se) |
| `/pair` | → `api/pair.js` (rewrite) |
| `/qr` | → `api/qr.js` (rewrite) |
| `/health` | → `api/health.js` (rewrite) |

## ⚠️ Limitations (zaroor padho)

- **Function timeout**: max 60s (`maxDuration: 60`) — QR/pairing code wakt pe aa jata hai, kaam karta hai
- **Saved Messages me Session ID / auth file bhejna guarantee nahi**: ye response ke *baad* hota hai, Vercel response ke baad function freeze kar sakta hai
- **515 auto-reconnect nahi chalega** — serverless me background process nahi rehta
- **Session keep-alive nahi** hota

Full behaviour (background delivery + auto-reconnect + keep-alive) ke liye **Railway / Render / Koyeb / Heroku** use karo (dekho `DEPLOY.md`).
