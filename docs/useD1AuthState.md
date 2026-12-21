# `useD1AuthState` — Cloudflare D1 Auth State

> **Adapter:** `useD1AuthState`
> **Driver:** built-in `fetch` (REST API) or Cloudflare Workers `D1Database` binding
> **Table:** `baileys_auth` (created automatically)
> **Install:** nothing extra — no npm peer needed

Cloudflare D1 is SQLite hosted by Cloudflare. Use REST mode from any Node.js host, or pass `env.DB` inside a Cloudflare Worker.

---

## Quick start

### REST API (works from any Node.js server)

```js
import makeWASocket, { useD1AuthState } from "@teamolduser/khichdi";

const { state, saveCreds, clearAuth, close } = await useD1AuthState({
  accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
  apiToken: process.env.CLOUDFLARE_API_TOKEN,
  databaseId: process.env.D1_DATABASE_ID,
  session: "bot-1",
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

- `accountId` falls back to `CLOUDFLARE_ACCOUNT_ID`.
- `apiToken` falls back to `CLOUDFLARE_API_TOKEN`.
- `databaseId` is **not** read from env automatically — pass `D1_DATABASE_ID` yourself.

### Workers binding

```js
export default {
  async fetch(request, env) {
    const { state, saveCreds } = await useD1AuthState(env.DB);
    // use with makeWASocket...
  },
};
```

Positional form: `(binding)`, `(databaseId, apiToken, session)`.

## Options

| Option         | Default                                 | Meaning                                              |
| -------------- | --------------------------------------- | ---------------------------------------------------- |
| `accountId`    | env `CLOUDFLARE_ACCOUNT_ID`             | Cloudflare account ID (REST)                         |
| `apiToken`     | env `CLOUDFLARE_API_TOKEN`              | Token with **Account → D1 → Edit**                    |
| `databaseId`   | — (required for REST)                   | D1 database UUID                                      |
| `binding`      | —                                       | Workers `D1Database` binding (`env.DB`)              |
| `endpoint`     | `https://api.cloudflare.com/client/v4`  | API base URL                                          |
| `fetch`        | global `fetch`                          | Custom fetch implementation                           |
| `timeoutMs`    | `30000`                                 | REST request timeout                                  |
| `retries`      | `3`                                     | Retries on 429/5xx                                    |
| `retryDelayMs` | `250`                                   | First retry delay (doubles each time)                 |
| `session`      | `default`                               | Session ID / namespace                                |
| `table`        | `baileys_auth`                          | Table name                                            |

---

## Account + database setup (where to get all values)

### 1. Create Cloudflare account + D1 database

1. Go to [dash.cloudflare.com](https://dash.cloudflare.com) → sign up / log in (free plan is fine).
2. Left menu → **Storage & Databases → D1** (or **Workers & Pages → D1**).
3. Click **Create database** → name it e.g. `wa-auth` → choose location → **Create**.
   - CLI alternative: `npx wrangler d1 create wa-auth`.

### 2. Get `D1_DATABASE_ID`

1. Open the database you just created.
2. The overview shows **Database ID** — a UUID like `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`.
3. Copy it → `D1_DATABASE_ID`.
4. CLI: `npx wrangler d1 list` also prints the ID.

### 3. Get `CLOUDFLARE_ACCOUNT_ID`

- On the right side of the Cloudflare dashboard (Workers/D1 page) under **Account details**, or from the browser URL (`dash.cloudflare.com/<32-char-hex>/...`).
- Copy the 32-character hex string → `CLOUDFLARE_ACCOUNT_ID`.

### 4. Create `CLOUDFLARE_API_TOKEN`

1. Click your profile → **My Profile → API Tokens**.
2. **Create Token** → **Custom token**.
3. Permissions: **Account → D1 → Edit**.
4. Account resources: include your account (or All accounts).
5. **Continue to summary → Create Token**.
6. Copy the token **now** — it is shown only once → `CLOUDFLARE_API_TOKEN`.

### 5. `.env`

```env
CLOUDFLARE_ACCOUNT_ID=0123456789abcdef0123456789abcdef
CLOUDFLARE_API_TOKEN=your-api-token-here
D1_DATABASE_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

The table is created automatically on first use by the adapter.

## Using with your bot

```js
const { state, saveCreds } = await useD1AuthState({
  accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
  apiToken: process.env.CLOUDFLARE_API_TOKEN,
  databaseId: process.env.D1_DATABASE_ID,
  session: process.env.SESSION_ID,
});
```

## Common errors

| Error                                                    | Fix                                                                 |
| -------------------------------------------------------- | ------------------------------------------------------------------- |
| `needs a D1 binding, or accountId, databaseId and apiToken` | Pass the Workers binding, or all three REST values                |
| `400` / `Authentication error` from REST API             | Token missing **D1 Edit** permission or wrong account              |
| `404` / `Invalid database`                               | `databaseId` is not a UUID from `wrangler d1 list`                  |
| `429` / `5xx`                                            | Adapter retries automatically; increase `retries`/`timeoutMs` if needed |
