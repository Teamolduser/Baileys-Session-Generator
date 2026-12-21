# `useNedbAuthState` — NeDB Auth State

> **Adapter:** `useNedbAuthState`
> **Driver:** `@seald-io/nedb` (ships with `@teamolduser/khichdi`)
> **No account, no URL** — local file or in-memory

NeDB is an embedded, file-based document DB (like a tiny MongoDB in a file). Good for local bots/tests, not for ephemeral hosts or multi-instance deployments.

---

## Quick start

```js
import makeWASocket, { useNedbAuthState } from "@teamolduser/khichdi";

const { state, saveCreds, clearAuth, close } = await useNedbAuthState({
  filename: "./auth.nedb",
  session: "bot-1",
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

In-memory (testing only):

```js
const a = await useNedbAuthState({ inMemory: true });
```

Your own `@seald-io/nedb` Datastore:

```js
import Datastore from "@seald-io/nedb";

const datastore = new Datastore({ filename: "./auth.nedb", autoload: true });
const a = await useNedbAuthState(datastore, { session: "bot-1" });
```

## Options

| Option      | Default      | Meaning                                                         |
| ----------- | ------------ | --------------------------------------------------------------- |
| `filename`  | —            | File to persist to (adapter opens the Datastore for you)        |
| `path`      | —            | Alias of `filename`                                             |
| `inMemory`  | `false`      | Keep everything in memory (nothing saved to disk)               |
| `datastore` | —            | Existing NeDB Datastore (adapter uses it as-is)                 |
| `session`   | `default`    | Namespace: keys become `<session>:<type>-<id>`                   |

Positional: `(datastore)`, `(filename)`, `(datastore, { session })`.

Returns `{ state, saveCreds, clearAuth, close }` — `close()` is a no-op placeholder (NeDB has no connection), `clearAuth()` deletes this session's documents.

---

## Setup (no account, no URL)

1. No signup, no cloud dashboard, no connection string.
2. Choose a local file path where the bot can write, e.g. `./auth.nedb` or `/data/auth.nedb`.
3. Call the adapter — the file is created automatically.
4. On Docker/VPS, put the file on a **persistent volume**; otherwise the session is lost on redeploy.
5. Back up the `.nedb` file if you want to preserve the login.

> Do **not** use `inMemory: true` in production — every restart will require re-pairing.

## Using with your bot

```js
const { state, saveCreds } = await useNedbAuthState({
  filename: "/data/auth.nedb",
  session: process.env.SESSION_ID,
});
```

## Common errors

| Problem                                | Fix                                                                   |
| -------------------------------------- | --------------------------------------------------------------------- |
| Session gone after restart/deploy      | Ephemeral filesystem — attach a volume or use a DB adapter             |
| `inMemory` used in production          | Switch to `filename` + volume                                          |
| Two bots share one file without session| Pass distinct `session` values                                         |
