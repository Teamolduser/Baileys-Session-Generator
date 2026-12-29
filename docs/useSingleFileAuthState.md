# `useSingleFileAuthState` — Single JSON File Auth State

> **Adapters in this file:** `useSingleFileAuthState`, `useSingleFileAuthStateLegacy`
> **Driver:** Node.js filesystem (`fs/promises` for the modern one, `fs.writeFileSync` for legacy)
> **No account, no URL** — one local JSON file

Stores the whole auth state in one JSON file. The **modern** adapter uses an in-memory LRU cache, a mutex, and a **3-second debounced atomic write** (`temp → rename`). The **legacy** adapter is deprecated and only kept for old code.

> **In this repo's auth server:** `useSingleFileAuthState` is the default when `DATABASE_URL` is not set (`AUTH_ADAPTER=auto`). The file is `AUTH_FILE` (default `auth_info/auth.json`), and each session is namespaced with `session: "<Session ID>"`. If `DATABASE_URL` is set, the server uses [`usePostgresAuthState`](./usePostgresAuthState.md) instead.

---

## Which one should I use?

| Adapter                        | Async?    | Write safety                               | Returns                                             |
| ------------------------------ | --------- | ------------------------------------------ | --------------------------------------------------- |
| `useSingleFileAuthState`       | yes       | debounced (3s) atomic temp→rename          | `{ state, saveCreds, saveState, clearAuth, flush }` |
| `useSingleFileAuthStateLegacy` | no (sync) | `writeFileSync` every `set()` — not atomic | `{ state, saveState }` (deprecated)                 |

**Use the modern `useSingleFileAuthState`.** Never use Legacy in production.

---

## Quick start (modern)

```js
import makeWASocket, { useSingleFileAuthState } from "@teamolduser/khichdi";

const s = await useSingleFileAuthState("auth.json");
// or: useSingleFileAuthState({ filename: "auth.json", session: "bot-1" })

const sock = makeWASocket({ auth: s.state });
sock.ev.on("creds.update", s.saveCreds);

// write right now instead of waiting for the 3s debounce
await s.flush();
```

Options:

| Option    | Meaning                                                     |
| --------- | ----------------------------------------------------------- |
| file path | Positional string, or `{ filename }` / `{ fileName }`       |
| `session` | Namespace inside the file: keys stored as `<session>:<key>` |

Returned methods:

- `saveCreds()` — saves creds (call on `creds.update`).
- `saveState()` — alias that flushes state to disk.
- `flush()` — force an immediate write (otherwise writes are debounced by 3s).
- `clearAuth()` — clears stored auth and resets creds in place.

### Legacy (deprecated — don't use in new code)

```js
import { useSingleFileAuthStateLegacy } from "@teamolduser/khichdi";

const { state, saveState } = useSingleFileAuthStateLegacy("auth.json");
// synchronous, rewrites the whole file on every set(), no cache/mutex
```

Only use it if some old script explicitly expects that exact synchronous behavior.

---

## Setup (no account, no URL)

1. No signup, no connection string.
2. Choose a file path, e.g. `./auth.json` or `/data/auth.json`.
3. Call the adapter — the file is created automatically when it starts.
4. **Call `flush()`** (or wait 3s) before shutting down if you want to be sure the latest creds hit disk.
5. On Docker/VPS mount the file/folder on a **persistent volume**. On ephemeral hosts the file is lost on redeploy — use a DB adapter instead.
6. Keep the file private: it contains your WhatsApp credentials.

## Using with your bot

```js
const s = await useSingleFileAuthState({
  filename: "/data/auth.json",
  session: process.env.SESSION_ID,
});
const sock = makeWASocket({ auth: s.state });
sock.ev.on("creds.update", s.saveCreds);
```

## Common errors

| Problem                           | Fix                                                                 |
| --------------------------------- | ------------------------------------------------------------------- |
| Creds not saved immediately       | Call `await s.flush()` instead of relying on the 3s debounce        |
| Session lost on restart/redeploy  | Ephemeral disk — add a volume or switch to a DB adapter             |
| Corrupt JSON after crash (Legacy) | Use the modern `useSingleFileAuthState` (atomic temp→rename writes) |
