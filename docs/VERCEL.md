# Vercel Deploy (serverless + container)

**Do modes hain:**

1. **Container mode** (`vercel.json` me `"framework": "container"`) — Vercel **Dockerfile** build karta hai, `yarn start` wala full server chalta hai (PORT env khud milta hai). Ye wahi experience hai jo Railway/Render jaisa hai.
2. **Serverless mode** — agar container mode kaam na kare ya pasand na ho, to `vercel.json` se `"framework": "container"` line hata do: phir `api/` functions (pair/qr/health) chalenge (limitations niche).

`vercel.json` `/pair`, `/qr`, `/health` ko rewrite karta hai — UI (`public/index.html`) bina badle hi kaam karta hai.

## Deploy steps

1. [vercel.com](https://vercel.com) → **Add New → Project** → ye GitHub repo import karo (Framework Preset: **Other**)
2. **Settings → Environment Variables** me `DATABASE_URL` add karo (Postgres/Supabase connection string)
   - Ya har request me body/query me `databaseUrl` bhi bhej sakte ho (multi-adapter auth state support hai)
3. **Deploy** — bas. `/health` → `{ok:true}`, `/pair`, `/qr` sab chalenge

## Endpoints

| URL | Container mode | Serverless mode |
|---|---|---|
| `/` | Docker server (UI) | static UI (`public/`) |
| `/pair` | Docker server | → `api/pair.js` (rewrite) |
| `/qr` | Docker server | → `api/qr.js` (rewrite) |
| `/health` | Docker server | → `api/health.js` (rewrite) |

## ⚠️ Serverless mode limitations (container mode me nahi hain)

- **Function timeout**: max 60s (`maxDuration: 60`) — QR/pairing code wakt pe aa jata hai, kaam karta hai
- **Saved Messages me Session ID / auth file bhejna guarantee nahi**: ye response ke *baad* hota hai, Vercel response ke baad function freeze kar sakta hai
- **515 auto-reconnect nahi chalega** — serverless me background process nahi rehta
- **Session keep-alive nahi** hota

Full behaviour ke liye container mode (ya **Railway / Render / Koyeb / Heroku** — dekho `DEPLOY.md`) use karo.
