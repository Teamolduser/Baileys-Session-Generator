# `usePostgresAuthState` — PostgreSQL Auth State

> **Adapters in this file:** `usePostgresAuthState`
> **Driver:** `pg` (ships with `@teamolduser/khichdi`)
> **Table:** `baileys_auth` (created automatically)
> **Used by:** this auth server as the default adapter when `DATABASE_URL` is set (`AUTH_ADAPTER=auto`)

This is the recommended adapter for hosted bots (Koyeb, Railway, HidenCloud, VPS) where the local disk is wiped on every redeploy. If `DATABASE_URL` is not set, the auth server defaults to [`useSingleFileAuthState`](./useSingleFileAuthState.md) instead (saved in `auth_info/auth.json`).

---

## Quick start

```js
import makeWASocket, { usePostgresAuthState } from "@teamolduser/khichdi";

const { state, saveCreds, clearAuth, close } = await usePostgresAuthState({
  connectionString: process.env.DATABASE_URL,
  session: "bot-1", // one session per bot
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds); // ⚠️ required
```

Positional forms also work:

```js
await usePostgresAuthState("postgresql://user:pass@host:5432/db");
await usePostgresAuthState("postgresql://user:pass@host:5432/db", "baileys_auth", "bot-1");
```

## Options

| Option                     | Default        | Meaning                                                        |
| -------------------------- | -------------- | -------------------------------------------------------------- |
| `connectionString` / `url` | —              | Postgres URL: `postgresql://user:pass@host:5432/db`            |
| `pool`                     | —              | Your own `pg.Pool` — adapter **does not close it**             |
| `config`                   | —              | Full `pg.Pool` config (when no `pool`/`connectionString` used) |
| `table`                    | `baileys_auth` | Table name — must match `[A-Za-z_][A-Za-z0-9_]*`               |
| `session`                  | `default`      | Session ID / namespace inside the same table                   |

- Pass **one shared `pg.Pool`** if you call it many times (the server does this, `max: 5`), otherwise every call opens a new pool.
- `clearAuth()` deletes every row for that session and resets creds in memory.
- `close()` only closes the pool if the adapter created it itself.

### Table schema (auto-created)

```sql
CREATE TABLE IF NOT EXISTS baileys_auth (
  session TEXT NOT NULL,
  type    TEXT NOT NULL,
  id      TEXT NOT NULL,
  value   TEXT NOT NULL,
  PRIMARY KEY (session, type, id)
);
```

No manual SQL is required. One row = one credential/Signal key. `session` = your Session ID in this repo.

---

## Account + database setup (where to get `DATABASE_URL`)

URL format: `postgresql://USER:PASSWORD@HOST:PORT/DBNAME`

If the password contains `@ : / # ?`, URL-encode it (`@` → `%40`).

### Option A — Supabase (free, easiest)

1. Go to [supabase.com](https://supabase.com) → sign up.
2. **New project** → project name, **Database password** (save it!), region (`ap-south-1` for India) → **Create**.
3. Wait for the project to finish provisioning.
4. Click the **Connect** button on the dashboard (or **Project Settings → Database → Connection string**).
5. Choose **Session pooler**:
   - Host: `aws-0-<region>.pooler.supabase.com`
   - Port: `5432`
   - User: `postgres.<project-ref>`
6. Copy the URI and replace `[YOUR-PASSWORD]` with the password from step 2.
7. Your URL looks like:

   ```env
   DATABASE_URL=postgresql://postgres.abcdefgh:MyPassword@aws-0-ap-south-1.pooler.supabase.com:5432/postgres
   ```

8. Forgot the password? **Project Settings → Database → Reset database password**.
9. After the first run (table created), enable RLS once in **SQL Editor**:

   ```sql
   ALTER TABLE baileys_auth ENABLE ROW LEVEL SECURITY;
   ```

   Do not add any policy — the server connects as `postgres`, which bypasses RLS, while Supabase's public REST API stays locked out.

> Avoid the **Direct connection** host (`db.<ref>.supabase.co`) on most hosts — it is IPv6-only. Use the **Session pooler** (port 5432). The **Transaction pooler** (port 6543) is for serverless; in beta `usePostgresAuthState2` is the better fit for that.

### Option B — Neon (free)

1. Go to [neon.tech](https://neon.tech) → sign up → **Create project**.
2. Open the project → **Connect** → copy the connection string.
3. Click **Show password** if it's hidden; it's already included in the copied URI.
4. Hosts containing `-pooler` are pooled endpoints — fine for a long-running bot.

### Option C — Railway

1. Open your Railway project → **New → Database → PostgreSQL**.
2. Open the database service → **Variables** → copy `DATABASE_URL`.

### Option D — Local / VPS

```bash
sudo apt install postgresql
sudo -u postgres psql
```

```sql
CREATE USER bot WITH PASSWORD 'strong-password';
CREATE DATABASE mydb OWNER bot;
```

```env
DATABASE_URL=postgresql://bot:strong-password@localhost:5432/mydb
```

### Using TLS / custom SSL

This 1.2.0 adapter passes `config` straight to `new pg.Pool(config)`. For a remote DB that needs relaxed TLS, pass a full config or your own pool:

```js
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await usePostgresAuthState({ pool, session: "bot-1" });
```

When you pass your own `pool`, the adapter never closes it.

---

## How this repo uses it

```js
// src/server.js
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });

const { state, saveCreds } = await usePostgresAuthState({
  pool,
  session: sessionId, // "session_Xk3…" or your custom ID
});
```

In your bot, use the **same DB** and the Session ID received from the auth server:

```js
const { state, saveCreds } = await usePostgresAuthState({
  connectionString: process.env.DATABASE_URL,
  session: process.env.SESSION_ID,
});
```

## Maintenance SQL

```sql
-- list sessions and row counts
SELECT session, count(*) AS rows FROM baileys_auth GROUP BY session;

-- delete one session manually
DELETE FROM baileys_auth WHERE session = 'session_Xk3…';
```

## Common errors

| Error                                                | Fix                                                                     |
| ---------------------------------------------------- | ----------------------------------------------------------------------- |
| `needs a pool, a connectionString, or a config`      | `DATABASE_URL` missing/empty                                            |
| `table name must be a plain identifier`              | Don't use `-`, spaces or `schema.table` in `table`                      |
| `self-signed certificate` / SSL error                | Set `ssl: { rejectUnauthorized: false }` in your pool/config            |
| `no pg_hba.conf entry … no encryption`               | Server requires SSL — add SSL in your pool/config                       |
| `too many connections`                               | Use one shared pool (`max: 5`) instead of creating a pool per call      |
| `ENOTFOUND` / IPv6 errors on Supabase                | Use the Session pooler URL, not the direct `db.*.supabase.co` host      |

> **Beta note:** `1.3.0-beta.x` adds `usePostgresAuthState2` (postgres.js driver, transaction-pooler detection) and `usePostgresAuthState3` (pg driver, `config` wins over URL + built-in `ssl: 'auto'`). `1.2.0` only ships `usePostgresAuthState`.
