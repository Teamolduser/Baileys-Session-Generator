# `useSQLiteAuthState` — SQLite Auth State (3 variants)

> **Adapters in this file:** `useSqliteAuthState`, `useSqliteAuthState2`, `useSqliteAuthStateBaileys`
> **Driver:** `better-sqlite3` (ships with `@teamolduser/khichdi`)
> **No account, no URL** — everything is stored in a local `.db` file.

SQLite is perfect for a single VPS / Docker container with a **persistent volume**. On hosts with ephemeral disks (Koyeb, Railway without volume, Heroku), the session disappears on every restart — use Postgres/Turso there instead.

---

## Which one should I use?

| Adapter                        | Root import       | Returns                                  | Notes                                                                             |
| ------------------------------ | ----------------- | ---------------------------------------- | --------------------------------------------------------------------------------- |
| `useSqliteAuthState` (Addons)  | yes, default name | `{ state, saveCreds }`                   | Simple; `dbPath` or existing `database`; no `clearAuth`/`close`                   |
| `useSqliteAuthState2` (Extras) | yes, `...2`       | `{ state, saveCreds, clearAuth, close }` | Elaina-compatible port; supports `session` namespace                              |
| `useSqliteAuthStateBaileys`    | yes, full suffix  | `{ state, saveCreds, close }`            | WhiskeySockets/Baileys port; every `set()` is atomic (`BEGIN IMMEDIATE … COMMIT`) |

All three create the same two tables: `creds` and `signal_keys` (WAL mode enabled).

```sql
CREATE TABLE IF NOT EXISTS creds      (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS signal_keys(type TEXT NOT NULL, id TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY (type, id));
```

---

## Quick start

### A) `useSqliteAuthState` — simple (default root name)

```js
import makeWASocket, { useSqliteAuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useSqliteAuthState({ dbPath: "./auth.db" });
// also: useSqliteAuthState("./auth.db")
// existing handle: useSqliteAuthState({ database: new Database("./auth.db") })

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

Options:

| Option     | Meaning                                                     |
| ---------- | ----------------------------------------------------------- |
| `dbPath`   | File path (created if missing). Positional `(dbPath)` works |
| `database` | Existing `better-sqlite3` `Database` instance               |

### B) `useSqliteAuthState2` — with `clearAuth` + `close` + `session`

```js
import makeWASocket, { useSqliteAuthState2 } from "@teamolduser/khichdi";

const a = await useSqliteAuthState2({ dbPath: "./auth.db", session: "bot-1" });

const sock = makeWASocket({ auth: a.state });
sock.ev.on("creds.update", a.saveCreds);

// when logged out:
await a.clearAuth();
await a.close();
```

Options: `dbPath` (alias `path`), `database` (existing handle — adapter won't close it), `session` (keys stored as `<session>:<key>`; default `default`). Positional: `(dbPath, session)`.

When you pass `dbPath`, the adapter owns and closes the handle in `close()`. When you pass `database`, you own it.

### C) `useSqliteAuthStateBaileys` — atomic every write

```js
import makeWASocket, { useSqliteAuthStateBaileys } from "@teamolduser/khichdi";

const b = await useSqliteAuthStateBaileys({ dbPath: "./auth.db" });
// ":memory:" also works for tests
// b.close() is synchronous

const sock = makeWASocket({ auth: b.state });
sock.ev.on("creds.update", b.saveCreds);
```

---

## "Setup" (no account, no URL)

1. Install the package as usual (no extra DB package needed — `better-sqlite3` is a dependency).
2. Pick a file path, e.g. `./auth.db` or `/data/auth.db`.
3. Call the adapter — the file and tables are created automatically.
4. **Keep the file on a persistent volume** when using Docker:

   ```bash
   docker run -v wa-auth:/data -e AUTH_DB=/data/auth.db ...
   ```

5. Back up the `.db` file if you want a backup of the session (the `-wal` / `-shm` files may also exist while the DB is open).

There is no signup, no dashboard, and no connection URL. The "URL" is simply the file path you choose.

## Using with your bot (same machine/volume)

```js
const { state, saveCreds } = await useSqliteAuthState2({
  dbPath: "/data/auth.db",
  session: process.env.SESSION_ID,
});
```

> ⚠️ On multi-instance / serverless / free hosts that reset the disk, use [usePostgresAuthState](./usePostgresAuthState.md) or [useTursoAuthState](./useTursoAuthState.md) instead.
