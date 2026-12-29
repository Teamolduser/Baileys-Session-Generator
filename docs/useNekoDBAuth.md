# `useNekoDBAuth` — NekoDB Auth State

> **Adapter:** `useNekoDBAuth`
> **Driver:** your connected NekoDB instance (you create it yourself)
> **Default collection:** `baileys_auth`
> **Returns:** `{ state, saveCreds, clearAuth }`

This is the only auth adapter whose name doesn't end in `AuthState`. You bring your own connected **NekoDB** client (`db.collection(name).helper()` style API) and the adapter stores the creds/keys inside a collection.

> **In this repo's auth server:** select **NekoDB** in the Auth System dropdown and paste `nekodb://username:password@host` as the Database URL, or set `NEKODB_URL`, or `NEKODB_HOST` + `NEKODB_USERNAME` + `NEKODB_PASSWORD`. The server creates the `@nekodb/client` connection for you (optional collection via `NEKODB_COLLECTION`, default `baileys_auth`).

---

## Quick start

```js
import makeWASocket, { useNekoDBAuth } from "@teamolduser/khichdi";

// `db` = your own connected NekoDB instance
const { state, saveCreds, clearAuth } = await useNekoDBAuth(
  db,
  "baileys_auth",
  { session: "bot-1" },
);

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

Object form:

```js
await useNekoDBAuth({
  db,
  collectionName: "baileys_auth",
  session: "bot-1",
});
```

Positional forms: `(db)`, `(db, collectionName, { session })`.

## Options

| Option                                             | Default        | Meaning                                                   |
| -------------------------------------------------- | -------------- | --------------------------------------------------------- |
| `db` / `client` / `instance`                       | —              | Connected NekoDB instance (must have `.collection(name)`) |
| `collectionName` / `collection` / `connectionName` | `baileys_auth` | Collection name                                           |
| `session`                                          | no prefix      | Namespace: keys stored as `<session>:<type>-<id>`         |

Returns `{ state, saveCreds, clearAuth }`. `clearAuth()` drops the whole collection when no `session` is set; with a session it only clears that session's keys. There is no `close()` — you own the client.

---

## Account + database setup

NekoDB is a client library/provider whose connection details come from **wherever you host NekoDB** (local/self-hosted or your chosen provider). There is no single official URL format — the adapter only needs an already connected `db` object.

### 1. Install / initialise your NekoDB client

```js
// pseudo-code — use the exact client setup from your NekoDB provider
const db = await createNekoDBClient({
  // host/url/key/credentials from your NekoDB dashboard or local config
});
```

### 2. Check the required methods

The adapter calls:

```js
const col = db.collection("baileys_auth").helper();
// uses col.findOne / col.upsert / col.deleteWhere / col.findMany
```

If your NekoDB setup exposes those methods on `db.collection(...).helper()`, you're good.

### 3. Where to get the URL/credentials

- **Local/self-hosted:** use the local/network host + port and any auth your NekoDB setup requires.
- **Managed provider:** open the provider dashboard → your database/service → connection details / URL / API key → pass them to your NekoDB client before calling `useNekoDBAuth`.
- Because `useNekoDBAuth` accepts the **connected `db` instance**, you don't put a NekoDB URL in `@teamolduser/khichdi` options — the URL lives in your own client init.

### 4. Keep the collection private

The collection holds your WhatsApp creds. Don't expose it via a public API; use provider auth/keys and least privilege.

## Using with your bot

```js
const { state, saveCreds } = await useNekoDBAuth({
  db,
  collectionName: "baileys_auth",
  session: process.env.SESSION_ID,
});
```

## Common errors

| Error                                                    | Fix                                                                  |
| -------------------------------------------------------- | -------------------------------------------------------------------- |
| `the first argument must be a connected NekoDB instance` | Pass a real connected `db` with `.collection()`, not a URL or config |
| `db.collection(...).helper is not a function`            | Your NekoDB client/API version doesn't match the expected shape      |
| Keys not visible in another bot                          | Different `session` (or none) → different key prefix                 |
| `clearAuth()` wiped other bots                           | Call it with a `session` option set, or per-bot collection           |
