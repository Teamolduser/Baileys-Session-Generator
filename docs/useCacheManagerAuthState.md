# `useCacheManagerAuthState` — cache-manager v5 Store Auth State

> **Adapter:** `useCacheManagerAuthState` (alias: `makeCacheManagerAuthState`)
> **Driver:** any [cache-manager](https://www.npmjs.com/package/cache-manager) v5 store implementing `get` / `set` / `del` / `keys`
> **No built-in account or URL** — the store you configure decides where it persists (memory, Redis, file, etc.)

Stores keys in a cache-manager store. A session key is **required** so keys from different bots don't collide.

> **In this repo's auth server:** select **cache-manager (Redis)** in the Auth System dropdown and paste a `redis://` or `rediss://` URL as the Database URL (the server creates a `cache-manager-ioredis-yet` Redis store), or set `CACHE_MANAGER_URL` / `REDIS_URL`.

---

## Quick start

```js
import makeWASocket, { useCacheManagerAuthState } from "@teamolduser/khichdi";

const { state, saveCreds, clearState } = await useCacheManagerAuthState({
  store: myCacheManagerStore,
  session: "bot-1", // or sessionKey
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

Positional form:

```js
await useCacheManagerAuthState(myStore, "bot-1");
```

## Options

| Option                    | Default  | Meaning                                             |
| ------------------------- | -------- | --------------------------------------------------- |
| `store`                   | —        | cache-manager v5 store with `get/set/del/keys`      |
| `session` / `sessionKey`  | — **(required)** | Session ID used as key namespace            |

Returns `{ state, saveCreds, clearState }` (note: `clearState()` — not `clearAuth()` — and there is no `close()`; you own the store).

---

## Store setup (where "URL" comes from)

This adapter does not connect to anything itself — you create the cache-manager store and pass it in. The actual connection URL/options depend on the store backend:

### Memory store (testing only)

```js
import { createCache } from "cache-manager";

const cache = createCache({ stores: [/* memory store is default */] });
// pass the store: cache.stores[0] (or whichever object exposes get/set/del/keys)
```

Memory disappears on restart — fine for tests, not production.

### Redis-backed cache-manager store

1. Create a Redis database (Upstash / Redis Cloud / local). See [useRedisAuthState.md](./useRedisAuthState.md) for the exact account/URL steps (`rediss://default:<password>@host:6379`).
2. Install cache-manager + the Redis store package (e.g. `cache-manager-ioredis-yet` / `@cacheable/redis` — pick the store compatible with your cache-manager version).
3. Create the store with `url: process.env.REDIS_URL`.
4. Pass that store object to `useCacheManagerAuthState({ store, session })`.

### Other cache-manager v5 stores

Any object with:

```ts
set(key, value, ttl?): Promise<void>
get(key): Promise<string | null | undefined>
del(key): Promise<void>
keys(pattern?): Promise<string[]>
```

works (file store, Mongo store, etc.). Check the store package docs for its connection URL/env variables.

### Required store check

```js
const store = {
  async get(k) {/* ... */},
  async set(k, v) {/* ... */},
  async del(k) {/* ... */},
  async keys(pattern) {/* ... */},
};
```

No account is created by `@teamolduser/khichdi`; create the underlying DB/cache account with its provider as usual.

## Using with your bot

```js
const { state, saveCreds } = await useCacheManagerAuthState({
  store: myStore,
  session: process.env.SESSION_ID,
});
```

## Common errors

| Error                                  | Fix                                                                 |
| -------------------------------------- | ------------------------------------------------------------------- |
| missing session error                  | Pass `session` / `sessionKey` — it is required by this adapter       |
| `store.get is not a function`          | Pass the actual cache-manager store object, not the cache wrapper   |
| Session lost after restart             | Store is memory-only or TTL/eviction wiped keys — use persistent store |
| Alias import error                     | `makeCacheManagerAuthState` is the same function alias              |
