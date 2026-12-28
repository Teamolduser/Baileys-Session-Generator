# `useMongoAuthState` — MongoDB Auth State (all 3 variants)

> **Adapters in this file:** `useMongoAuthState`, `useMongoAuthState2`, `useMongoFileAuthState`
> **Driver:** `mongodb` (ships with `@teamolduser/khichdi`)
> **Default collection:** `baileys_auth`
> **Document `_id` / key layout:** session-scoped, `_id = <session>:<key>`

All three MongoDB adapters are covered here so you can pick the right one and avoid duplicate setup.

---

## Which one should I use?

| Adapter                 | What you pass                                                               | Returns                                      | Notes                                                                                                                                           |
| ----------------------- | --------------------------------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `useMongoAuthState`     | **Anything** — a URI string, `{ uri }`, or an existing collection (default) | `{ state, saveCreds }` (plus adapter result) | Root default; auto-detects URI vs collection. If you pass a URI it delegates to `useMongoAuthState2`; if a collection → `useMongoFileAuthState` |
| `useMongoAuthState2`    | `uri`/`url`, `client`, `db`, or `collection`                                | `{ state, saveCreds, clearAuth, close }`     | Creates unique index `{ session, type, id }`, session support, `clearAuth` + `close`                                                            |
| `useMongoFileAuthState` | An existing collection handle you created with mongoose or native driver    | `{ state, saveCreds }`                       | Low-level collection-only adapter                                                                                                               |

> In `1.4.0` the bare `useMongoAuthState` is the smart wrapper: pass a string/`{ uri }` for URI mode, or a collection for handle mode. `useMongoAuthState2` is the full-featured Elaina-compatible adapter.

---

## Quick start

### From a URI (easiest — like Atlas)

```js
import makeWASocket, { useMongoAuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useMongoAuthState({
  uri: process.env.MONGODB_URI,
  dbName: "whatsapp", // optional — URI's default db otherwise
  collectionName: "baileys_auth", // default
  session: "bot-1", // default "default"
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds); // ⚠️ required
```

### `useMongoAuthState2` (full control + `clearAuth`/`close`)

```js
import { useMongoAuthState2 } from "@teamolduser/khichdi";

const a = await useMongoAuthState2({
  uri: process.env.MONGODB_URI,
  dbName: "whatsapp",
  collectionName: "baileys_auth",
  session: "bot-1",
});

// a.state, a.saveCreds, a.clearAuth(), a.close()
```

Positional form: `(uri)`, `(uri, collectionName, session)`.

### With your own collection handle

```js
import { MongoClient } from "mongodb";
import { useMongoFileAuthState } from "@teamolduser/khichdi";

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const collection = client.db("whatsapp").collection("baileys_auth");

const { state, saveCreds } = await useMongoFileAuthState(collection, {
  session: "bot-1",
});
```

`useMongoAuthState(collection, { session })` also works and routes to this adapter.

## Options

| Option           | Default        | Meaning                                                          |
| ---------------- | -------------- | ---------------------------------------------------------------- |
| `uri` / `url`    | —              | MongoDB connection string (required in URI mode)                 |
| `client`         | —              | Existing `MongoClient` — **never closed** by adapter             |
| `db`             | —              | Existing `Db` instance — **never closed**                        |
| `collection`     | —              | Existing collection handle — **never closed**                    |
| `clientOptions`  | —              | Forwarded to `new MongoClient(uri, clientOptions)` (Mongo2)      |
| `dbName`         | driver default | Database name with `uri`/`client`                                |
| `collectionName` | `baileys_auth` | Collection name when no `collection` passed                      |
| `session`        | `default`      | Namespace inside one collection; `_id`s become `<session>:<key>` |

TLS: `mongodb+srv://` enables TLS automatically. For a plain `mongodb://` remote host, the adapter enables TLS unless `tls`/`ssl` is set in the URI or `clientOptions`.

---

## Account + database setup (where to get `MONGODB_URI`)

### MongoDB Atlas free tier (M0)

1. Go to [cloud.mongodb.com](https://cloud.mongodb.com) → sign up / log in.
2. **Create** a new project → **Build a Database** → choose **M0 Free** → pick AWS/GCP/Azure + region near you → **Create Deployment**.
3. **Database Access → Add New Database User**:
   - Authentication: Password
   - Username: e.g. `botuser`
   - Password: generate a strong password (avoid `@ : / # ?`, or URL-encode it)
   - Role: **Read and write to any database** (or just your database)
   - **Add User**
4. **Network Access → Add IP Address**:
   - Add your server's static IP, or `0.0.0.0/0` for hosted bots whose IP changes / testing.
   - **Confirm**.
5. **Database → Clusters → Connect**:
   - Click **Connect** → **Drivers** → **Node.js**.
   - Copy the connection string:

     ```
     mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
     ```

6. Replace `<username>` and `<password>` with the real values. Optionally insert a database name after the host:

   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/whatsapp?retryWrites=true&w=majority
   ```

7. Put it in `.env`:

   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/whatsapp?retryWrites=true&w=majority
   MONGODB_DB=whatsapp
   ```

The collection is created automatically on first write.

### Local MongoDB (no account)

```bash
# Docker
docker run -d -p 27017:27017 --name mongo mongo:7
```

```env
MONGODB_URI=mongodb://localhost:27017/whatsapp
```

No username/password needed locally.

### Other providers

MongoDB Atlas, self-hosted VPS (`apt install mongodb-org`), Railway MongoDB template, etc. — any provider gives you a `mongodb://` or `mongodb+srv://` URI in its dashboard under **Connect**.

## Using with your bot

```js
const { state, saveCreds } = await useMongoAuthState2({
  uri: process.env.MONGODB_URI,
  dbName: process.env.MONGODB_DB || "whatsapp",
  session: process.env.SESSION_ID,
});
```

## Common errors

| Error                                             | Fix                                                                           |
| ------------------------------------------------- | ----------------------------------------------------------------------------- |
| `could not resolve a MongoDB database/collection` | Pass `uri`, `client`, `db`, or `collection`                                   |
| `must support createIndex()` (Mongo2)             | Pass a real native/mongoose collection with `createIndex`                     |
| `Authentication failed`                           | Wrong Atlas username/password — reset user password, URL-encode special chars |
| `ENOTFOUND` / timeout on Atlas                    | Server IP not whitelisted in **Network Access** → add `0.0.0.0/0` for testing |
| `Server selection timed out`                      | Network/firewall blocks port 27017/27015; or TLS mismatch on non-SRV host     |
