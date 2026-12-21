# `useMultiFileAuthState` — Local Folder Auth State

> **Adapter:** `useMultiFileAuthState`
> **Driver:** Node.js filesystem (`fs/promises`)
> **No account, no URL** — stores files in a folder

Stores the full auth state in a single folder: `creds.json` + one JSON file per Signal key (`<type>-<id>.json`). This is the classic Baileys adapter — great for local testing, but for production on ephemeral hosts use a DB adapter.

---

## Quick start

```js
import makeWASocket, { useMultiFileAuthState } from "@teamolduser/khichdi";

const { state, saveCreds, clearAuth } = await useMultiFileAuthState("auth_info");
// or: await useMultiFileAuthState({ foldername: "auth_info", session: "bot-2" })
//       → auth_info/bot-2/

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

Positional / object forms:

```js
useMultiFileAuthState("auth_info");
useMultiFileAuthState("auth_info", { session: "bot-2" });
useMultiFileAuthState({ foldername: "auth_info", session: "bot-2" });
useMultiFileAuthState({ folder: "auth_info" }); // `folder` is also accepted
```

## Options

| Option       | Default | Meaning                                                                 |
| ------------ | ------- | ----------------------------------------------------------------------- |
| folder path  | —       | Positional string, or `{ foldername }` / `{ folder }`                   |
| `session`    | none    | Namespace inside the folder: files live in `<folder>/<session>/`        |

Returns `{ state, saveCreds, clearAuth }` — `clearAuth()` removes the session's stored files.

Writes are atomic (`temp → rename`) and guarded per-file by a mutex/batching layer, but it's still filesystem storage: don't use it on ephemeral disks for production.

---

## Setup (no account, no URL)

1. No signup or cloud dashboard needed.
2. Choose a folder path where the process can write, e.g. `auth_info` or `/data/wa-auth`.
3. Call `useMultiFileAuthState(folder)` — the folder and files are created automatically.
4. On Docker/VPS, mount the folder on a **persistent volume**:

   ```bash
   docker run -v wa-auth:/data/auth_info ...
   ```

5. Back up the folder if you want to preserve the login. Keep it private — `creds.json` grants full access to the WhatsApp account.
6. To use per-bot isolation in one folder, pass `{ session: "bot-1" }` etc.

## Using with your bot

```js
const { state, saveCreds } = await useMultiFileAuthState({
  foldername: "/data/auth_info",
  session: process.env.SESSION_ID,
});
```

> ⚠️ On Koyeb/Railway/Heroku/serverless without a volume, the folder disappears on redeploy → you'd have to pair again. Use [Postgres](./usePostgresAuthState.md), [MongoDB](./useMongoAuthState.md), [SQLite+volume](./useSQLiteAuthState.md), or another DB adapter there.
