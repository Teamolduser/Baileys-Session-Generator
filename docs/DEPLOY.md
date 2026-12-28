# Deploy Guide — Dockerfile ke through

Ye app ek **long-running WhatsApp socket server** hai, isliye sirf wo platforms chalega jo Docker container 24/7 chala sakte hain. Port env `PORT` se aata hai (default 8000), health check `/health` pe hai.

**Zaroori env:** `DATABASE_URL` (required — Postgres auth state). **Optional:** `SESSION_PREFIX`, `SESSION_MSG_BUILDER` (`v1`/`v2`), `IDLE_TIMEOUT_MS`.

> ⚠️ **Vercel sirf container mode me chalega** (`vercel.json` = `"framework": "container"` → Dockerfile build) — steps: [VERCEL.md](VERCEL.md). Serverless-functions mode supported nahi hai (persistent WhatsApp socket nahi ban sakta). Railway/Render/Koyeb/Heroku direct supported hain.

---

## Railway

1. [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo** → ye repo select karo
2. Railway khud `Dockerfile` + `railway.json` detect karega (builder: DOCKERFILE)
3. Service ke **Variables** me `DATABASE_URL` add karo
4. Deploy hone ke baad **Settings → Networking → Generate Domain** — bas, live

Config: `railway.json` (healthcheck `/health`, fail hone par auto-restart)

## Render

1. [render.com](https://render.com) → **New → Blueprint** → repo select karo (`render.yaml` khud pick hoga)
2. `DATABASE_URL` ka value puchega — Supabase/Postgres ka connection string daalo
3. **Apply** — Docker build hoke deploy ho jayega, health check `/health` pe

Note: **free plan pe service 15 min idle ke baad so jati hai** — WhatsApp session keep-alive ke liye paid plan (Starter) better hai.

## Koyeb

Option A (CLI):

```bash
koyeb app init baileys-session-generator \
  --git github.com/Teamolduser/Baileys-Session-Generator \
  --dockerfile Dockerfile \
  --port 8000
```

Option B (UI): [app.koyeb.com](https://app.koyeb.com) → **Create Service** → GitHub repo → build type **Dockerfile** → port `8000`, health check `/health` → `DATABASE_URL` env add karo → Deploy

Config: `koyeb.yaml`

## Heroku

```bash
heroku login
heroku create baileys-session-generator
heroku stack:set container
heroku config:set DATABASE_URL="postgres://..."
git push heroku master
```

Heroku `heroku.yml` se Docker image build karta hai, `$PORT` env khud set karta hai (server use kar leta hai). `app.json` se ek-click Deploy Button bhi ban sakta hai.

## Fly.io

1. [fly.io](https://fly.io) → `fly launch` (repo folder me — `fly.toml` khud pick hoga)
2. `fly secrets set DATABASE_URL="postgres://..."`
3. `fly deploy` — health check `/health` pe

Config: `fly.toml` (`auto_stop_machines = false` — socket keep-alive ke liye machine band nahi hogi).

## Hugging Face Spaces (Docker)

Space banake is repo ka code push karo — `README.md` ke top pe HF frontmatter (`sdk: docker`, `app_port: 8000`) chahiye. Free tier pe Space 48h inactivity me sleep hota hai aur persistent storage paid hai — **`DATABASE_URL` zaroor set karo**.

Full steps + limits → [HUGGINGFACE.md](HUGGINGFACE.md)

## Termux (Android)

Phone pe hi server — one-shot script:

```bash
pkg install -y curl bash && curl -fsSL https://raw.githubusercontent.com/Teamolduser/Baileys-Session-Generator/master/termux-setup.sh -o termux-setup.sh && bash termux-setup.sh
```

Full guide + tips → [TERMUX.md](TERMUX.md)

## Dokku / Scalingo / Coolify / Northflank (Procfile wale)

- `Procfile` (`web: yarn start`) — Dokku, Scalingo, Glitch jaise Procfile-based platforms seedha chalenge
- Coolify / Northflank: repo connect karo, **Dockerfile** builder select karo, port `8000`, health `/health`, `DATABASE_URL` env set karo — bas

---

## Kya kaam karega, kya nahi

| Platform                                | Docker              | Long-running socket          | Status                                         |
| --------------------------------------- | ------------------- | ---------------------------- | ---------------------------------------------- |
| Railway                                 | ✅                  | ✅                           | `railway.json`                                 |
| Render                                  | ✅                  | ✅ (free me sleep)           | `render.yaml`                                  |
| Koyeb                                   | ✅                  | ✅                           | `koyeb.yaml`                                   |
| Heroku                                  | ✅                  | ✅                           | `heroku.yml` + `app.json`                      |
| Fly.io                                  | ✅                  | ✅ (auto-stop off)           | `fly.toml`                                     |
| Dokku / Scalingo / Coolify / Northflank | ✅                  | ✅                           | `Procfile` / Dockerfile                        |
| Hugging Face Spaces                     | ✅                  | ⚠️ (48h sleep, storage paid) | frontmatter → [HUGGINGFACE.md](HUGGINGFACE.md) |
| Termux (Android)                        | —                   | ✅ (wake-lock)               | `termux-setup.sh` → [TERMUX.md](TERMUX.md)     |
| Vercel                                  | ✅ (container mode) | ✅                           | `vercel.json` → [VERCEL.md](VERCEL.md)         |
