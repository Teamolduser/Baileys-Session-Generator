# `useTursoAuthState` — Turso / libSQL Auth State

> **Adapter in 1.2.0:** `useTursoAuthState`
> **Driver:** `@libsql/client` (optionalDependency — install it if missing: `yarn add @libsql/client`)
> **Table:** `baileys_auth` (created automatically)
> **Works with:** remote Turso cloud **or** a local SQLite file

Turso is hosted libSQL (SQLite-compatible). Good for serverless/edge and for free hosted bots without a Postgres instance.

> **Beta note:** `1.3.0-beta.x` adds `useTursoWebAuthState` (remote only, `@tursodatabase/serverless`) and `useTursoDatabaseAuthState` (local file only, `@tursodatabase/database`). Those names do not exist in `1.2.0`.

---

## Quick start

```js
import makeWASocket, { useTursoAuthState } from "@teamolduser/khichdi";

// remote Turso database
const { state, saveCreds, clearAuth, close } = await useTursoAuthState({
  url: process.env.TURSO_URL, // libsql://my-bot-db-user.turso.io
  authToken: process.env.TURSO_AUTH_TOKEN,
  session: "bot-1",
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

```js
// local file — no account or token needed
await useTursoAuthState({ path: "./auth.db", session: "bot-1" });
```

Positional forms: `(url)`, `(url, token, session)`, `(path)`.

## Options

| Option      | Default        | Meaning                                                            |
| ----------- | -------------- | ------------------------------------------------------------------ |
| `url`       | —              | `libsql://…turso.io`, or `file:…` / `http(s)://…`; wins over `path` |
| `path`      | —              | Local file path; converted to `file:<path>`                         |
| `authToken` | —              | Turso database token (needed for remote)                            |
| `client`    | —              | Existing `@libsql/client` client (not closed by adapter)            |
| `session`   | `default`      | Session ID / namespace                                              |
| `table`     | `baileys_auth` | Table name — plain identifier only                                  |

Table created automatically:

```sql
CREATE TABLE IF NOT EXISTS baileys_auth (
  session TEXT NOT NULL,
  type    TEXT NOT NULL,
  id      TEXT NOT NULL,
  value   TEXT NOT NULL,
  PRIMARY KEY (session, type, id)
);
```

---

## Account + database setup (where to get `TURSO_URL` and `TURSO_AUTH_TOKEN`)

### 1. Create account + database

1. Go to [turso.tech](https://turso.tech) → **Sign up** (GitHub login works).
2. Install the Turso CLI (or use the dashboard):

   ```bash
   curl -sSfL https://get.tur.so/install.sh | bash
   turso auth login
   turso db create my-bot-db
   ```

   Or in the web dashboard: **Create Database** → choose a name and region.

### 2. Get the URL (`TURSO_URL`)

```bash
turso db show my-bot-db --url
```

It prints something like:

```
libsql://my-bot-db-yourname.turso.io
```

Copy that into `TURSO_URL`. You can also find it in the dashboard database overview ("Database URL").

### 3. Create a token (`TURSO_AUTH_TOKEN`)

```bash
turso db tokens create my-bot-db
```

The printed JWT is your `TURSO_AUTH_TOKEN`. Copy it immediately — create a new one any time if it leaks.

Dashboard path: database → **Create Token** / **Connect** → copy the auth token.

### 4. `.env`

```env
TURSO_URL=libsql://my-bot-db-yourname.turso.io
TURSO_AUTH_TOKEN=eyJhbGciOi...
```

### Local file (no account)

```env
# nothing to set — just pass { path: "./auth.db" }
```

## Using with your bot

```js
const { state, saveCreds } = await useTursoAuthState({
  url: process.env.TURSO_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
  session: process.env.SESSION_ID,
});
```

## Common errors

| Error                                              | Fix                                                              |
| -------------------------------------------------- | ---------------------------------------------------------------- |
| `needs a path … or a url`                          | Pass `{ url, authToken }` or `{ path }`                          |
| `Cannot find module '@libsql/client'`              | Install the optional dependency: `yarn add @libsql/client`       |
| `401` / `Unauthorized` from Turso                  | Wrong/expired `TURSO_AUTH_TOKEN`; create a new token             |
| `table name must be a plain identifier`            | Don't use `-`, spaces or a schema in `table`                     |
