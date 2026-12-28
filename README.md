<div align="center">

# 📱 Baileys Session Generator

**Link a WhatsApp account with a QR code or pairing code → get a Session ID in your own WhatsApp.**

Credentials are saved to PostgreSQL when `DATABASE_URL` is set, or to a local JSON file (`useSingleFileAuthState`) when it isn't. Built on [`@teamolduser/khichdi`](https://www.npmjs.com/package/@teamolduser/khichdi) (Baileys fork).

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D24-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Khichdi](https://img.shields.io/badge/khichdi-1.4.0-087F8C)](https://www.npmjs.com/package/@teamolduser/khichdi)
[![Express](https://img.shields.io/badge/Express-server-000000?logo=express&logoColor=white)](https://expressjs.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-optional-4169E1?logo=postgresql&logoColor=white)](docs/usePostgresAuthState.md)
[![CI](https://github.com/Teamolduser/Baileys-Session-Generator/actions/workflows/ci.yml/badge.svg)](https://github.com/Teamolduser/Baileys-Session-Generator/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-5AAA95)](#-license)

**One-click deploy:**

[![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/new/template?template=https://github.com/Teamolduser/Baileys-Session-Generator)
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Teamolduser/Baileys-Session-Generator)
[![Deploy to Heroku](https://www.herokucdn.com/deploy/button.svg)](https://heroku.com/deploy?template=https://github.com/Teamolduser/Baileys-Session-Generator)
[![Deploy to Koyeb](https://www.koyeb.com/static/images/deploy/button.svg)](https://app.koyeb.com/deploy?type=git&repository=github.com/Teamolduser/Baileys-Session-Generator&branch=master&builder=dockerfile)

[📘 Auth Adapters](docs/AUTH-STATES.md) · [🧭 Usage Guide](docs/AUTH-SYSTEMS-GUIDE.md) · [☁️ Deploy Guide](docs/DEPLOY.md) · [🤖 Postgres Setup](docs/usePostgresAuthState.md)

</div>

> ⚠️ **Unofficial library** — your WhatsApp number can get **banned**. Use a spare number.
> **Node.js >= 24** is required.

---

## 📖 Contents

|                                   |                                             |                                                        |
| --------------------------------- | ------------------------------------------- | ------------------------------------------------------ |
| [✨ Features](#-features)         | [🚀 Quick start](#-quick-start)             | [⚙️ Configuration](#️-configuration)                    |
| [🧠 How it works](#-how-it-works) | [🖥️ Web UI](#️-web-ui)                       | [🔌 API](#-api)                                        |
| [🧩 Servers](#-servers)           | [☁️ Deploy](#️-deploy)                       | [🤖 Use in your bot](#-use-the-session-id-in-your-bot) |
| [🛡️ Security](#️-security-notes)   | [📁 Project structure](#-project-structure) | [📄 License](#-license)                                |

---

## ✨ Features

- **Two linking modes** — Pair Code (phone number) and QR Scanner, both in a mobile-first web UI.
- **Custom Session ID** — use your own ID (`my-bot-01`) or let the server generate one (`session_<22 random chars>`). Works in both Pair and QR tabs.
- **Automatic storage default** — `DATABASE_URL` set → `usePostgresAuthState`; no `DATABASE_URL` → `useSingleFileAuthState` (`auth_info/auth.json`). Works out of the box without a database.
- **Auth System selector in UI** — pick any khichdi adapter (local files/SQLite/NeDB, PostgreSQL / MySQL / MongoDB / Redis / Turso / NekoDB variants, or Cloudflare D1 / AWS DynamoDB / S3 / R2 / Firebase / Firestore / Data Connect / cache-manager). `Default (from server)` uses the server's auth system (no Database URL needed); every database/cloud auth system requires a Database URL in the UI field (with that adapter's URL format) and won't continue without it; filling a Database URL requires selecting an Auth System.
- **Bring your own adapter** — `AUTH_ADAPTER` can select any built-in adapter name (see the table below), or `custom` with your own module.
- **Session ID delivery** — an interactive message with a **📋 Copy Session ID** button arrives in your WhatsApp **Saved Messages** once linked. Pick the builder per request (`msgBuilder=v1|v2`) or set `SESSION_MSG_BUILDER`; file-based auth adapters also receive their auth file as a document.
- **Three server entrypoints** — `src/server.js` (Express, default), `src/server-express.js` (Express version) and `src/server-http.js` (`node:http` variant) — same endpoints.
- **All 26 khichdi auth-state adapters documented** — Postgres, MySQL, SQLite, Mongo, Redis, Turso, D1, S3, R2, Firebase, DynamoDB + more → [docs/AUTH-STATES.md](docs/AUTH-STATES.md).
- **Step-by-step usage guide** — how to pick an Auth System in the web UI and read the same session from your bot, for every adapter → [docs/AUTH-SYSTEMS-GUIDE.md](docs/AUTH-SYSTEMS-GUIDE.md).

---

## 🚀 Quick start

```bash
git clone https://github.com/Teamolduser/Baileys-Session-Generator
cd Baileys-Session-Generator
yarn                        # or: npm install
cp .env.example .env        # optional: add DATABASE_URL for Postgres
yarn start:env              # → [api] http://localhost:8000
```

Open **http://localhost:8000/** in your browser.

- **No `DATABASE_URL`?** Nothing else needed — sessions are saved locally in `auth_info/auth.json` (`useSingleFileAuthState`).
- **Want Postgres?** Set `DATABASE_URL` in `.env` — `usePostgresAuthState` is selected automatically. In the UI, leave **Auth System** on `Default` to use that env config; or select an auth system (e.g. PostgreSQL) and paste its **Database URL** — when a DB auth system is selected, the Database URL is required and the request won't continue without it. Step-by-step guide → [docs/usePostgresAuthState.md](docs/usePostgresAuthState.md) (Supabase / Neon / Railway / local).

---

## ⚙️ Configuration

### Environment variables

| Variable              | Default               | Purpose                                                                                    |
| --------------------- | --------------------- | ------------------------------------------------------------------------------------------ |
| `DATABASE_URL`        | — (optional)          | PostgreSQL connection string. If set → `usePostgresAuthState` by default                   |
| `AUTH_ADAPTER`        | `auto`                | Override adapter: `auto`, any adapter name from the table below, or `custom`               |
| `AUTH_FILE`           | `auth_info/auth.json` | JSON file used by `useSingleFileAuthState` (and passed to custom modules)                  |
| `PORT`                | `8000`                | HTTP port                                                                                  |
| `SESSION_PREFIX`      | `session_`            | Generated Session ID = prefix + 22 random chars                                            |
| `SESSION_MSG_BUILDER` | `v1`                  | Session message builder: `v1` = `Button` (native Copy), `v2` = `ButtonV2` (legacy buttons) |
| `IDLE_TIMEOUT_MS`     | `180000` (3m)         | Close the socket if the account isn't linked within this time                              |

### Choosing another adapter

- `AUTH_ADAPTER=auto` (default): `postgres` when `DATABASE_URL` is non-empty, otherwise `singlefile`.
- Built-in options and the env vars they read:

  | `AUTH_ADAPTER`         | Env vars                                                                                                                                      |
  | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
  | `postgres`             | `DATABASE_URL` (optional `POSTGRES_TABLE`)                                                                                                    |
  | `singlefile`           | `AUTH_FILE` (default `auth_info/auth.json`)                                                                                                   |
  | `singlefile-legacy`    | `AUTH_FILE` (deprecated; single session only)                                                                                                 |
  | `multifile`            | `AUTH_DIR` (default `auth_info`)                                                                                                              |
  | `sqlite`               | `SQLITE_PATH` / `AUTH_DB_PATH` (default `auth_info/auth.db`)                                                                                  |
  | `sqlite-baileys`       | `SQLITE_PATH` / `AUTH_DB_PATH` (default `auth_info/auth.db`)                                                                                  |
  | `sqlite-v1`            | `SQLITE_PATH` / `AUTH_DB_PATH` (legacy; single session only)                                                                                  |
  | `mysql`                | `MYSQL_URI` (optional `MYSQL_TABLE`)                                                                                                          |
  | `mongo`                | `MONGODB_URI` (optional `MONGODB_DB`, `MONGODB_COLLECTION`)                                                                                   |
  | `mongo-file`           | `MONGODB_URI` (optional `MONGODB_DB`, `MONGODB_COLLECTION`)                                                                                   |
  | `mongo-v1`             | `MONGODB_URI` (optional `MONGODB_DB`, `MONGODB_COLLECTION`)                                                                                   |
  | `redis`                | `REDIS_URL` (optional `REDIS_PREFIX`)                                                                                                         |
  | `redis-v2`             | `REDIS_URL` (optional `REDIS_PREFIX`)                                                                                                         |
  | `turso`                | `TURSO_URL` + `TURSO_AUTH_TOKEN`, or `TURSO_PATH` (optional `TURSO_TABLE`)                                                                    |
  | `nedb`                 | `NEDB_PATH` (default `auth_info/auth.nedb`)                                                                                                   |
  | `nekodb`               | `NEKODB_URL` (`nekodb://user:pass@host`) or `NEKODB_HOST` + `NEKODB_USERNAME` + `NEKODB_PASSWORD` (optional `NEKODB_COLLECTION`)              |
  | `d1`                   | `D1_URL` or `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` + `D1_DATABASE_ID` (optional `D1_TABLE`)                                         |
  | `dynamodb`             | `DYNAMODB_TABLE` + `AWS_REGION` / AWS credentials (optional `DYNAMODB_PREFIX`, `DYNAMODB_ENDPOINT`)                                           |
  | `s3` / `s3-db`         | `S3_BUCKET` + `AWS_REGION` / AWS credentials (optional `S3_ENDPOINT`, `S3_PREFIX`, `S3_FLUSH_INTERVAL_MS`)                                    |
  | `r2` / `r2-db`         | `R2_BUCKET` + `R2_ACCOUNT_ID` (or `R2_ENDPOINT`) + `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` (optional `R2_PREFIX`, `R2_FLUSH_INTERVAL_MS`) |
  | `firebase-rtdb`        | `FIREBASE_DATABASE_URL` (optional `FIREBASE_SERVICE_ACCOUNT`, `FIREBASE_PROJECT_ID`, `FIREBASE_PREFIX`)                                       |
  | `firestore`            | `FIREBASE_PROJECT_ID` (optional `FIREBASE_SERVICE_ACCOUNT`, `FIRESTORE_DATABASE_ID`, `FIREBASE_PREFIX`)                                       |
  | `firebase-dataconnect` | `FIREBASE_DATACONNECT_ENDPOINT` + `FIREBASE_DATACONNECT_ACCESS_TOKEN` (optional table/session column env)                                     |
  | `cache-manager`        | `CACHE_MANAGER_URL` or `REDIS_URL` (`redis://` or `rediss://`)                                                                                |

### Database URL formats for the UI selector

Local adapters (SQLite, SQLite Baileys, SQLite Legacy, Single File, Single File Legacy, Multi File, NeDB) don't need a Database URL. Every other selector option requires a Database URL in the UI profile; URL-encode credentials if they contain special characters (or use query params where noted):

| Auth System                    | Database URL format                                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| PostgreSQL                     | `postgres://user:pass@host:5432/db` or `postgresql://...`                                                                            |
| MySQL / MariaDB                | `mysql://user:pass@host:3306/db` or `mariadb://...`                                                                                  |
| MongoDB / (File) / (Auto)      | `mongodb://user:pass@host:27017/db` or `mongodb+srv://...`                                                                           |
| Redis / Redis (node-redis)     | `redis://user:pass@host:6379` or `rediss://...`                                                                                      |
| Turso                          | `libsql://<db>.turso.io` or `https://...` (+ `TURSO_AUTH_TOKEN`)                                                                     |
| NekoDB                         | `nekodb://user:pass@host`                                                                                                            |
| Cloudflare D1                  | `d1://<accountId>:<apiToken>@<databaseId>` (or `d1://<accountId>/<databaseId>?apiToken=...`)                                         |
| AWS DynamoDB                   | `dynamodb://<accessKeyId>:<secretAccessKey>@<region>/<table>` (or `dynamodb://<region>/<table>?accessKeyId=...&secretAccessKey=...`) |
| AWS S3 / S3 (Single DB)        | `s3://<accessKeyId>:<secretAccessKey>@<bucket>?region=<region>` (query `endpoint`, `forcePathStyle`, `prefix` optional)              |
| Cloudflare R2 / R2 (Single DB) | `r2://<accountId>:<accessKeyId>:<secretAccessKey>@<bucket>` (or `r2://<bucket>?accountId=...&accessKeyId=...&secretAccessKey=...`)   |
| Firebase Realtime DB           | `https://<project>-default-rtdb.<region>.firebasedatabase.app` (+ `FIREBASE_SERVICE_ACCOUNT` env)                                    |
| Cloud Firestore                | `firestore://<projectId>` (+ `FIREBASE_SERVICE_ACCOUNT` env; optional `?databaseId=...`)                                             |
| Firebase Data Connect          | connector endpoint `https://firebasedataconnect.googleapis.com/v1/...?accessToken=...` (or `FIREBASE_DATACONNECT_ACCESS_TOKEN` env)  |
| cache-manager (Redis)          | `redis://user:pass@host:6379` or `rediss://...`                                                                                      |

- For the S3/R2/DynamoDB/Firebase/cache-manager adapters, the URL formats above cover the common case; for any extra option not exposed in a URL (or a cloud adapter variant) use `AUTH_ADAPTER=custom` and point `AUTH_ADAPTER_MODULE` at a small ESM file:

  ```js
  // auth-mongo.js — run with AUTH_ADAPTER=custom AUTH_ADAPTER_MODULE=./auth-mongo.js
  import { useS3AuthState } from "@teamolduser/khichdi";

  export default async function createAuthState(sessionId) {
    return useS3AuthState({
      bucket: process.env.S3_BUCKET,
      session: sessionId,
    });
  }
  ```

  `createAuthState(sessionId)` must return `{ state, saveCreds, ... }` (optional `clearAuth`, `close`, `flush`). See the [adapter docs](docs/AUTH-STATES.md) for each adapter's options / credentials.

---

## 🧠 How it works

```
POST /pair  or  GET /qr
        │
        ▼  new Session ID  (or your custom sessionId)
creds + Signal keys saved in selected auth storage:
  DATABASE_URL set → Postgres table baileys_auth
  no DATABASE_URL  → auth_info/auth.json (useSingleFileAuthState)
        │
        ▼  enter the pairing code / scan the QR
WhatsApp sends a "515 restart" → server reconnects with the same Session ID
        │
        ▼  connection open
~0.5s later → one interactive message to your own WhatsApp (Saved Messages):
           ✅ Session Linked + Session ID + 📋 Copy Session ID button
           (file-based adapters also get their auth file as a document;
            if buttons fail, a plain-text fallback with the ID is sent)
        │
        ▼
socket closes ~0.8s later. Credentials remain in storage for your bot.
```

- Unlinked sockets close automatically after `IDLE_TIMEOUT_MS` (3 min).
- Every `/pair` / `/qr` API call creates a new session + socket.
- The WA Web version is fetched once and cached, so the 515 reconnect doesn't wait on another version lookup.
- In Postgres mode one shared `pg.Pool` (`max: 5`) is reused across requests.
- In single-file mode writes are flushed before a 515 reconnect and on socket close.

---

## 🖥️ Web UI

| Tab            | What you can do                                                                                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pair Code**  | Pick country (242 codes, searchable), enter WhatsApp number, optional Custom Session ID → get an 8-char pairing code (4-4 tiles, tap to copy).                                    |
| **QR Scanner** | Optional Custom Session ID → live QR code with refresh timer + session countdown. If the socket drops, a **Connection Lost** state appears with **Refresh** / **Reload** buttons. |
| **Both tabs**  | **Auth System** selector + Database URL field (per-request adapter), **Message Builder** picker (`v1` native copy / `v2` legacy buttons), compact stats bar with odometer timers. |
| **Linked**     | Shows the Session ID with tap-to-copy once pairing succeeds.                                                                                                                      |

Custom Session ID rules: `A-Z a-z 0-9 _ -`, **4–64 characters**. Validation happens in the browser and on the server.

---

## 🔌 API

| Method | Endpoint                              | Purpose                      |
| ------ | ------------------------------------- | ---------------------------- |
| `POST` | `/pair`                               | Generate a pairing code      |
| `GET`  | `/qr`                                 | Get a QR string              |
| `GET`  | `/health`                             | `{"ok":true,"port":8000}`    |
| `GET`  | `/` `/pair` `/qr` (Accept: text/html) | Web UI (`public/index.html`) |

### Pairing code

```bash
curl -X POST http://localhost:8000/pair \
  -H 'Content-Type: application/json' \
  -d '{"number":"919876543210"}'
# → {"pairingCode":"ABCD-1234","sessionId":"session_Xk3…","note":"code generated"}
```

`number` = digits only with country code (`+`, spaces, `-` are stripped automatically).
Phone: **WhatsApp → Settings → Linked Devices → Link a Device → Link with phone number** → enter the code.

### QR

```bash
curl http://localhost:8000/qr
# → {"qr":"2@AbCd…","sessionId":"session_Xk3…","note":"qr ready"}
```

Turn the string into an image, e.g.:

```
https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=<URL-ENCODED-QR>
```

Scan from **WhatsApp → Linked Devices → Link a Device**.

### Custom Session ID

```bash
# pairing code
curl -X POST http://localhost:8000/pair \
  -H 'Content-Type: application/json' \
  -d '{"number":"919876543210","sessionId":"my-bot-01"}'

# QR
curl 'http://localhost:8000/qr?sessionId=my-bot-01'
```

- The ID becomes the `session` key in the selected storage — use the **same value** as `session: "my-bot-01"` in your bot.
- If the ID belongs to an **already linked** account, the server returns `409` (prevents hijacking someone else's session). An unfinished ID can be reused.
- Both the Pair Code and QR tabs on the web page have the optional Custom Session ID box.

### Message Builder (msgBuilder)

The "✅ WhatsApp Session Linked" message is built with khichdi's MessageBuilder. Choose per request:

| Value          | Behaviour                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------- |
| `v1` (default) | `Button` — native **📋 Copy Session ID** button (`cta_copy`), rendered by most clients              |
| `v2`           | `ButtonV2` — legacy button payload with copy code, for clients that don't render the v1 copy button |

```bash
# pairing code with v2 buttons
curl -X POST http://localhost:8000/pair \
  -H 'Content-Type: application/json' \
  -d '{"number":"919876543210","msgBuilder":"v2"}'

# QR with v2 buttons
curl 'http://localhost:8000/qr?sessionId=my-bot-01&msgBuilder=v2'
```

Set `SESSION_MSG_BUILDER=v2` to change the default server-wide. Invalid values fall back to the default.

### Errors

| Status | Meaning                                                                         |
| ------ | ------------------------------------------------------------------------------- |
| `400`  | Missing `number` in `/pair`, invalid `sessionId` format, or malformed JSON body |
| `409`  | `sessionId` already belongs to a linked account                                 |
| `413`  | JSON body over 1 MB                                                             |
| `500`  | `{"error":"…"}` — DB / socket error                                             |

If no code or QR arrives within 30 seconds, `pairingCode` / `qr` is `null` and `note` tells you to retry.

---

## 🧩 Servers

Three entrypoints, identical behaviour and endpoints — pick one:

| File                    | What                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------ |
| `src/server.js`         | **Express** — default, used by `yarn start` / `yarn start:env`                       |
| `src/server-express.js` | Express version: `node --env-file=.env src/server-express.js`                        |
| `src/server-http.js`    | `node:http` variant — same endpoints and behaviour, no Express dependency at runtime |

---

## ☁️ Deploy

### One-click deploy buttons

Click a button, set `DATABASE_URL` when asked, done:

| Platform                    | Deploy                                                                                                                                                                                                          | Config file used                            |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| **Railway**                 | [![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/new/template?template=https://github.com/Teamolduser/Baileys-Session-Generator)                                                      | `railway.json`                              |
| **Render**                  | [![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Teamolduser/Baileys-Session-Generator)                                           | `render.yaml`                               |
| **Heroku**                  | [![Deploy to Heroku](https://www.herokucdn.com/deploy/button.svg)](https://heroku.com/deploy?template=https://github.com/Teamolduser/Baileys-Session-Generator)                                                 | `heroku.yml` + `app.json`                   |
| **Koyeb**                   | [![Deploy to Koyeb](https://www.koyeb.com/static/images/deploy/button.svg)](https://app.koyeb.com/deploy?type=git&repository=github.com/Teamolduser/Baileys-Session-Generator&branch=master&builder=dockerfile) | `koyeb.yaml`                                |
| **Vercel** (container mode) | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Teamolduser/Baileys-Session-Generator)                                                        | `vercel.json` → [VERCEL.md](docs/VERCEL.md) |

### All platforms

| Platform                  | Config file                        | Guide                                                                          |
| ------------------------- | ---------------------------------- | ------------------------------------------------------------------------------ |
| Railway                   | `railway.json`                     | [DEPLOY.md](docs/DEPLOY.md#railway)                                            |
| Render                    | `render.yaml`                      | [DEPLOY.md](docs/DEPLOY.md#render)                                             |
| Koyeb                     | `koyeb.yaml`                       | [DEPLOY.md](docs/DEPLOY.md#koyeb)                                              |
| Heroku                    | `heroku.yml` + `app.json`          | [DEPLOY.md](docs/DEPLOY.md#heroku)                                             |
| Fly.io                    | `fly.toml`                         | [DEPLOY.md](docs/DEPLOY.md#flyio)                                              |
| Vercel (container)        | `vercel.json`                      | [VERCEL.md](docs/VERCEL.md)                                                    |
| Hugging Face Spaces       | README frontmatter (`sdk: docker`) | [HUGGINGFACE.md](docs/HUGGINGFACE.md)                                          |
| Termux (Android)          | `termux-setup.sh`                  | [TERMUX.md](docs/TERMUX.md)                                                    |
| Dokku / Scalingo / Glitch | `Procfile`                         | [DEPLOY.md](docs/DEPLOY.md#dokku--scalingo--coolify--northflank-procfile-wale) |
| Coolify / Northflank      | `Dockerfile`                       | [DEPLOY.md](docs/DEPLOY.md#dokku--scalingo--coolify--northflank-procfile-wale) |
| Docker / VPS              | `Dockerfile`                       | below                                                                          |

### Docker

```bash
docker build -t wa-auth .
docker run -p 8000:8000 --env-file .env -v wa-auth:/app/auth_info wa-auth
```

`.env` is not copied into the image (it's in `.dockerignore`) — pass env vars at runtime.
If you don't use `DATABASE_URL`, the volume keeps `auth_info/auth.json` across container restarts.

> ⚠️ **Avoid serverless platforms** (Vercel functions, Lambda, Cloudflare Workers). The function freezes after the response, breaking the 515 reconnect, Session ID delivery, and idle timer. Use an always-on host. (Vercel works only in **container mode**, which this repo ships.)

---

## 🤖 Use the Session ID in your bot

Use the **same auth adapter / storage** (and the same database or file) and put the Session ID in `session`:

```js
import makeWASocket, {
  DisconnectReason,
  usePostgresAuthState,
  useSingleFileAuthState,
} from "@teamolduser/khichdi";

const session = process.env.SESSION_ID; // "session_Xk3…" or your custom ID

const auth = process.env.DATABASE_URL
  ? await usePostgresAuthState({
      connectionString: process.env.DATABASE_URL,
      session,
    })
  : await useSingleFileAuthState({
      filename: process.env.AUTH_FILE || "auth_info/auth.json",
      session,
    });

const { state, saveCreds, clearAuth } = auth;
const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);

sock.ev.on("connection.update", async ({ connection, lastDisconnect }) => {
  if (connection === "close") {
    const code = lastDisconnect?.error?.output?.statusCode;
    if (code === DisconnectReason.loggedOut) await clearAuth();
  }
});
```

> If the server uses another `AUTH_ADAPTER` (SQLite, Mongo, Redis, …), use the same adapter and options in your bot too — see the matching doc below. For a copy-paste bot example for **every Auth System** (local, database and cloud) with the exact server env vars, see the [Auth Systems Usage Guide](docs/AUTH-SYSTEMS-GUIDE.md).

### Per-adapter setup guides

| Provider                                   | Docs                                                        | Provider      | Docs                                                            |
| ------------------------------------------ | ----------------------------------------------------------- | ------------- | --------------------------------------------------------------- |
| PostgreSQL                                 | [usePostgresAuthState.md](docs/usePostgresAuthState.md)     | MongoDB       | [useMongoAuthState.md](docs/useMongoAuthState.md)               |
| MySQL / MariaDB                            | [useMySQLAuthState.md](docs/useMySQLAuthState.md)           | Redis         | [useRedisAuthState.md](docs/useRedisAuthState.md)               |
| SQLite                                     | [useSQLiteAuthState.md](docs/useSQLiteAuthState.md)         | AWS S3        | [useS3AuthState.md](docs/useS3AuthState.md)                     |
| Turso / libSQL                             | [useTursoAuthState.md](docs/useTursoAuthState.md)           | Cloudflare R2 | [useR2AuthState.md](docs/useR2AuthState.md)                     |
| Cloudflare D1                              | [useD1AuthState.md](docs/useD1AuthState.md)                 | AWS DynamoDB  | [useDynamoDBAuthState.md](docs/useDynamoDBAuthState.md)         |
| Firebase (RTDB / Firestore / Data Connect) | [useFirebaseAuthState.md](docs/useFirebaseAuthState.md)     | NeDB          | [useNedbAuthState.md](docs/useNedbAuthState.md)                 |
| NekoDB                                     | [useNekoDBAuth.md](docs/useNekoDBAuth.md)                   | Local folder  | [useMultiFileAuthState.md](docs/useMultiFileAuthState.md)       |
| Single JSON file                           | [useSingleFileAuthState.md](docs/useSingleFileAuthState.md) | cache-manager | [useCacheManagerAuthState.md](docs/useCacheManagerAuthState.md) |

Index + shared contract + migration guide → [docs/AUTH-STATES.md](docs/AUTH-STATES.md).

---

## 🛡️ Security notes

This server has **no auth and no rate limiting**, and CORS is `*`. On a public URL anyone can hammer `/pair` / `/qr` and fill your DB with sessions/sockets. Before exposing it:

- Add **rate limiting** at a reverse proxy / WAF (Cloudflare, nginx `limit_req`).
- Use a strong DB password; never commit `.env`. Leaked? Rotate immediately.
- On Supabase, enable **RLS** on `baileys_auth` with no policy ([guide](docs/usePostgresAuthState.md)).
- Periodically delete rows from unfinished sessions:

  ```sql
  DELETE FROM baileys_auth WHERE session NOT IN (
    SELECT session FROM baileys_auth WHERE type = 'creds' AND value LIKE '%\"registered\":true%'
  );
  ```

### Known limits

- The web page's **Linked** success screen reads `connected` / `sessionId` from `/health`, but `/health` returns only `{ ok, port }`. So the Session ID arrives **only as a WhatsApp message**; the web page doesn't show it automatically yet.
- `/qr` returns the QR available when the request finishes; WhatsApp rotates QRs roughly every 20s — scan quickly.
- Each `/pair` / `/qr` API call creates a new socket; if linking isn't completed it closes after `IDLE_TIMEOUT_MS`.

---

## 📁 Project structure

```
src/
  server.js                 ← Express server (default)
  server-express.js         ← Express version (same endpoints and behaviour)
  server-http.js            ← node:http variant (same endpoints, no Express)
  auth-state.js             ← adapter selector: Postgres when DATABASE_URL is set, else single-file JSON
public/index.html           ← web UI (Pair Code + QR Scanner + custom session ID)
auth_info/                  ← local single-file sessions (gitignored)
docs/
  AUTH-STATES.md            ← index of all auth-state adapters
  AUTH-SYSTEMS-GUIDE.md     ← how to use every Auth System in the UI + bot
  DEPLOY.md                 ← platform-by-platform deploy steps
  VERCEL.md                 ← Vercel container-mode deploy
  HUGGINGFACE.md            ← Hugging Face Spaces (Docker) deploy
  TERMUX.md                 ← Android/Termux setup
  use*AuthState*.md         ← per-provider setup docs (account + DB + URL/credentials)
Dockerfile                  ← Node 24 + Yarn 4 (+ HEALTHCHECK)
railway.json / render.yaml / koyeb.yaml / heroku.yml / app.json / fly.toml / vercel.json / Procfile
termux-setup.sh             ← Android one-shot setup
u.sh                        ← git commit/push helper
.github/workflows/          ← CI, Docker, Pages
```

## 📄 License

MIT
