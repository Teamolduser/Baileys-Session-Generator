# `useRedisAuthState` — Redis Auth State (2 variants)

> **Adapters in this file:** `useRedisAuthState`, `useRedisAuthState2`
> **Drivers:** `useRedisAuthState` prefers `ioredis` (dependency), falls back to `redis` (node-redis); `useRedisAuthState2` uses node-redis `redis`
> **Key layout:** `<prefix>:<session>:<type>` / prefix `baileys_auth`

Redis is fast and great when you run many bots or want quick key reads. Make sure Redis persistence (RDB/AOF) is enabled on your provider — otherwise the session can disappear on restart.

---

## Which one should I use?

| Adapter              | Client                              | Notes                                               |
| -------------------- | ----------------------------------- | --------------------------------------------------- |
| `useRedisAuthState`  | `ioredis` (preferred) or node-redis | One hash per type: `<prefix>:<session>:<type>`      |
| `useRedisAuthState2` | node-redis `redis` (v4+)            | `closeClient: true` also closes a client you passed |

Both return `{ state, saveCreds, clearAuth, close }`.

---

## Quick start

```js
import makeWASocket, { useRedisAuthState } from "@teamolduser/khichdi";

const { state, saveCreds, clearAuth, close } = await useRedisAuthState({
  uri: process.env.REDIS_URL, // or url
  session: "bot-1",
  prefix: "baileys_auth",
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

```js
// useRedisAuthState2 (node-redis)
import { useRedisAuthState2 } from "@teamolduser/khichdi";

const a = await useRedisAuthState2({
  url: process.env.REDIS_URL,
  session: "bot-1",
  prefix: "baileys_auth",
});
```

Your own client:

```js
const a = await useRedisAuthState({
  client: myIoRedisClient,
  session: "bot-1",
});
```

## Options

| Option        | Default        | Meaning                                                                          |
| ------------- | -------------- | -------------------------------------------------------------------------------- |
| `uri` / `url` | —              | Connection URL (`redis://` / `rediss://`)                                        |
| `client`      | —              | Existing client — adapter **does not close it** (unless `closeClient` on Redis2) |
| `config`      | —              | Extra ioredis / node-redis client options                                        |
| `session`     | `default`      | Session ID / namespace                                                           |
| `prefix`      | `baileys_auth` | Key prefix                                                                       |
| `closeClient` | `false`        | Redis2 only: close a user-supplied client in `close()`                           |

Positional: `(uri)`, `(uri, session)`, `({ client })`.

---

## Account + database setup (where to get `REDIS_URL`)

URL format: `redis://[user:password@]host:6379` — use `rediss://` for TLS.

### Option A — Upstash (free, serverless-friendly)

1. Go to [console.upstash.com](https://console.upstash.com) → sign up / log in.
2. **Create Database** → name, type (Regional / Global), region near your bot → **Create**.
3. Open the database → **Details / Connect**:
   - Copy the **Endpoint** (host) and **Password**.
   - Use the TLS URL:

     ```env
     REDIS_URL=rediss://default:<PASSWORD>@<HOST>:6379
     ```

     (Note `rediss://` with double `s` — Upstash requires TLS.)
4. Enable **Persistence** in the database settings if available; check eviction isn't wiping keys.

### Option B — Redis Cloud (free tier)

1. Go to [redis.io/cloud](https://redis.io/cloud) → sign up.
2. Create a free database (pick region/cloud).
3. Open the database → **Connect** → copy the connection URL (`redis://default:password@host:port` or `rediss://...`).
4. Put it in `REDIS_URL`.

### Option C — Local / VPS

```bash
sudo apt install redis-server
```

Default URL:

```env
REDIS_URL=redis://localhost:6379
```

To add a password, edit `/etc/redis/redis.conf`:

```
requirepass strong-password
```

```env
REDIS_URL=redis://default:strong-password@localhost:6379
```

Restart Redis: `sudo systemctl restart redis-server`.

> ⚠️ Keep RDB/AOF persistence on (`save` / `appendonly yes`). If the provider evicts keys under memory pressure, credentials can be lost.

## Using with your bot

```js
const { state, saveCreds } = await useRedisAuthState({
  uri: process.env.REDIS_URL,
  session: process.env.SESSION_ID,
  prefix: "baileys_auth",
});
```

## Common errors

| Error                                  | Fix                                                                  |
| -------------------------------------- | -------------------------------------------------------------------- |
| `needs a client, a uri or a url`       | `REDIS_URL` empty or not passed                                      |
| `redis client exposes none of ...`     | Pass a real ioredis / node-redis client                              |
| `ECONNREFUSED` / TLS errors on Upstash | Use `rediss://` (double s) + correct password/host                   |
| Session lost after restart             | Persistence is off or eviction policy deleting keys — enable RDB/AOF |
| `WRONGPASS` / NOAUTH                   | Password missing or wrong in URL; URL-encode special chars           |
