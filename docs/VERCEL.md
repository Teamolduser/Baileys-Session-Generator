# Vercel Deploy (Dockerfile container mode)

Vercel **`"framework": "container"`** ke through **Dockerfile** build karta hai — poora `yarn start` server chalta hai, bilkul Railway/Render jaisa. `/pair`, `/qr`, `/health` sab `src/server.js` ke routes hain — koi alag functions ki zaroorat nahi.

Server `PORT` env padta hai (default 8000) — Vercel apna PORT khud set karta hai.

## Deploy steps

1. [vercel.com](https://vercel.com) → **Add New → Project** → ye GitHub repo import karo (Framework Preset: **Other**)
2. **Settings → Environment Variables** me `DATABASE_URL` add karo (Postgres/Supabase connection string)
   - Ya har request me body/query me `databaseUrl` bhi bhej sakte ho (multi-adapter auth state support hai)
3. **Deploy** — bas. `/health` → `{ok:true}`, `/pair`, `/qr` sab chalenge

## Full behaviour (container mode)

- WhatsApp session keep-alive ✅
- 515 / restartRequired auto-reconnect ✅
- Saved Messages me Session ID / auth file delivery ✅
- Idle timeout (`IDLE_TIMEOUT_MS`) ✅

## Old serverless functions (api/) wale version ke baare me

Pehle ek serverless version tha (`api/` folder) — usme Vercel functions per-request chalte the aur background delivery/keep-alive guarantee nahi tha. Ab container mode hai to wo hata diya gaya hai — src/server.js hi sab handle karta hai.
