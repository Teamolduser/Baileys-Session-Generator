# Auth-State Adapters — Index

`@teamolduser/khichdi@1.4.0` ships **30 auth-state adapters** (the 26-adapter base set plus 4 added from the 1.3.0 line: `usePostgresAuthState2`, `usePostgresAuthState3`, `useTursoWebAuthState`, `useTursoDatabaseAuthState`), grouped into **16 provider docs** (variants of the same provider are combined into one file).

> Requires **Node.js >= 24**. ⚠️ Unofficial library — your WhatsApp number can get banned. Use a spare number.
> Each link below has full setup steps: account creation, database setup, where to get the URL/credentials, options, and examples.

> **This repo's auth server defaults:** `DATABASE_URL` set → `usePostgresAuthState`; `DATABASE_URL` not set → `useSingleFileAuthState` (`AUTH_FILE`, default `auth_info/auth.json`). You can override with `AUTH_ADAPTER` or a custom module — see the [README](../README.md#choosing-another-adapter).
>
> `src/auth-state.js` imports and re-exports the core adapter set from `@teamolduser/khichdi@1.4.0` (26 `use*` hooks, 2 `make*` factories, and `migrateAuthState`). None are called automatically at startup — users decide which adapter to use. The 1.3.0-line adapters (`usePostgresAuthState2/3`, `useTursoWebAuthState`, `useTursoDatabaseAuthState`) are not re-exported here — import them directly from `@teamolduser/khichdi` (e.g. via `AUTH_ADAPTER=custom`).
>
> The web UI **Auth System** selector exposes every adapter (including variants). Local adapters need no Database URL; database/cloud adapters require their Database URL in the UI field — see the [README database URL formats](../README.md#database-url-formats-for-the-ui-selector).
>
> 📘 **Using an Auth System end-to-end (web UI → Session ID → bot code)?** Follow the [Auth Systems Usage Guide](./AUTH-SYSTEMS-GUIDE.md) — it has the UI steps, env vars and a copy-paste bot snippet for every provider.

## Adapter docs

| Provider / family    | Adapter exports                                                                    | DB / account setup                                                                                                      |
| -------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **PostgreSQL**       | `usePostgresAuthState`                                                             | [usePostgresAuthState.md](./usePostgresAuthState.md) — Supabase / Neon / Railway / local, `DATABASE_URL`                |
| **MySQL / MariaDB**  | `useMySQLAuthState`                                                                | [useMySQLAuthState.md](./useMySQLAuthState.md) — Railway / Aiven / local, `MYSQL_URI`                                   |
| **SQLite**           | `useSqliteAuthState`, `useSqliteAuthState2`, `useSqliteAuthStateBaileys`           | [useSQLiteAuthState.md](./useSQLiteAuthState.md) — local `.db` file, persistent volume                                  |
| **Turso / libSQL**   | `useTursoAuthState`                                                                | [useTursoAuthState.md](./useTursoAuthState.md) — Turso URL + token, or local file                                       |
| **Cloudflare D1**    | `useD1AuthState`                                                                   | [useD1AuthState.md](./useD1AuthState.md) — account ID, database ID, API token / Workers binding                         |
| **MongoDB**          | `useMongoAuthState`, `useMongoAuthState2`, `useMongoFileAuthState`                 | [useMongoAuthState.md](./useMongoAuthState.md) — MongoDB Atlas / local, `MONGODB_URI`                                   |
| **Redis**            | `useRedisAuthState`, `useRedisAuthState2`                                          | [useRedisAuthState.md](./useRedisAuthState.md) — Upstash / Redis Cloud / local, `REDIS_URL`                             |
| **AWS S3**           | `useS3AuthState`, `useS3DbAuthState`                                               | [useS3AuthState.md](./useS3AuthState.md) — bucket + region + IAM access keys                                            |
| **Cloudflare R2**    | `useR2AuthState`, `useR2DbAuthState`                                               | [useR2AuthState.md](./useR2AuthState.md) — bucket + account ID + R2 API token                                           |
| **AWS DynamoDB**     | `useDynamoDBAuthState`                                                             | [useDynamoDBAuthState.md](./useDynamoDBAuthState.md) — table (`pk`/`sk` String keys) + IAM keys                         |
| **Firebase**         | `useFirebaseAuthState`, `useFirestoreAuthState`, `useFirebaseDataConnectAuthState` | [useFirebaseAuthState.md](./useFirebaseAuthState.md) — project + service account JSON + RTDB URL / Firestore project ID |
| **NeDB**             | `useNedbAuthState`                                                                 | [useNedbAuthState.md](./useNedbAuthState.md) — local file or in-memory                                                  |
| **NekoDB**           | `useNekoDBAuth`                                                                    | [useNekoDBAuth.md](./useNekoDBAuth.md) — your connected NekoDB instance                                                 |
| **Local folder**     | `useMultiFileAuthState`                                                            | [useMultiFileAuthState.md](./useMultiFileAuthState.md) — folder on persistent disk                                      |
| **Single JSON file** | `useSingleFileAuthState`, `useSingleFileAuthStateLegacy`                           | [useSingleFileAuthState.md](./useSingleFileAuthState.md) — one JSON file; legacy deprecated                             |
| **cache-manager**    | `useCacheManagerAuthState` (alias `makeCacheManagerAuthState`)                     | [useCacheManagerAuthState.md](./useCacheManagerAuthState.md) — your cache-manager v5 store                              |

> Stable **1.4.0** includes the former beta adapters: `usePostgresAuthState2`, `usePostgresAuthState3`, `useTursoWebAuthState`, `useTursoDatabaseAuthState`. Notes are inside the relevant provider docs.

---

## Which adapter should I pick?

| Situation                                                   | Adapter                                                |
| ----------------------------------------------------------- | ------------------------------------------------------ |
| Local testing, no setup                                     | `useMultiFileAuthState`                                |
| Single VPS / Docker with a persistent volume                | `useSqliteAuthState2`                                  |
| Hosted bot (Koyeb / Railway / HidenCloud) where disk resets | **`usePostgresAuthState`** (Supabase / Neon free tier) |
| Already using MongoDB Atlas                                 | `useMongoAuthState2`                                   |
| Many bots / fast key reads                                  | `useRedisAuthState`                                    |
| Serverless / edge                                           | `useD1AuthState` or `useTursoAuthState`                |
| Only object storage available                               | `useS3AuthState` / `useR2AuthState`                    |

---

## Common usage pattern

Every adapter follows the same envelope — only the setup function options differ:

```js
import makeWASocket, { usePostgresAuthState } from "@teamolduser/khichdi";

const { state, saveCreds, clearAuth, close } = await usePostgresAuthState({
  connectionString: process.env.DATABASE_URL,
  session: "bot-1",
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds); // ⚠️ required
```

### Argument shapes

Most adapters accept all of these:

```js
await useXAuthState("connection-url"); // positional 1
await useXAuthState("connection-url", "table", "bot-1"); // positional 2
await useXAuthState({ connectionString, table, session }); // options object
await useXAuthState({ pool }); // your own pool/client/handle
```

`url` is accepted as an alias of `connectionString` / `uri`.

### Return values

| Adapter family                                | Returns                                                     |
| --------------------------------------------- | ----------------------------------------------------------- |
| DB / cloud adapters                           | `{ state, saveCreds, clearAuth, close }`                    |
| `useMultiFileAuthState`                       | `{ state, saveCreds, clearAuth }`                           |
| `useSingleFileAuthState`                      | `{ state, saveCreds, saveState, clearAuth, flush }`         |
| `useSingleFileAuthStateLegacy`                | `{ state, saveState }` (sync, deprecated)                   |
| `useSqliteAuthState` (Addons)                 | `{ state, saveCreds }`                                      |
| `useSqliteAuthStateBaileys`                   | `{ state, saveCreds, close }`                               |
| `useMongoAuthState` / `useMongoFileAuthState` | `{ state, saveCreds }`                                      |
| `useNedbAuthState`                            | `{ state, saveCreds, clearAuth, close }` (close is a no-op) |
| `useCacheManagerAuthState`                    | `{ state, saveCreds, clearState }`                          |
| `useNekoDBAuth`                               | `{ state, saveCreds, clearAuth }`                           |

### Ownership rule

- If you pass your own `pool` / `client` / `db` / `collection` / `store`, the adapter **never closes it** (except `useRedisAuthState2` with `closeClient: true`).
- If you pass a URL/path, the adapter creates the connection and `close()` closes it.
- `clearAuth()` deletes every record for that session and resets creds in memory so the old login can't be written back.

### `session`

A namespace so many bots can share one table/bucket/collection/folder. Default `"default"`. In this auth server, `session` = the **Session ID** (`session_Xk3…` or a custom ID).

Common defaults: SQL table `baileys_auth`, Mongo collection `baileys_auth`, Redis/S3/R2/DynamoDB/Firebase prefix `baileys_auth`.

---

## Migration between backends

```js
import {
  migrateAuthState,
  useMultiFileAuthState,
  usePostgresAuthState,
} from "@teamolduser/khichdi";

const from = await useMultiFileAuthState("auth_info");
const to = await usePostgresAuthState({
  connectionString: process.env.DATABASE_URL,
  session: "bot-1",
});

const result = await migrateAuthState({ from, to, verify: true });
console.log(result); // { creds, counts, verified, warnings }
await to.saveCreds(); // ⚠️ await it, otherwise you may need to pair again
```

| Option         | Default | Meaning                                      |
| -------------- | ------- | -------------------------------------------- |
| `batchSize`    | `100`   | Keys copied per batch                        |
| `skipExisting` | `true`  | Skip ids already in destination (safe retry) |
| `verify`       | `true`  | Verify source/destination ids after copy     |
| `logger`       | —       | Optional logger                              |

The source adapter must support `list`.

---

## Full bot skeleton

```js
import makeWASocket, {
  DisconnectReason,
  usePostgresAuthState,
} from "@teamolduser/khichdi";

async function start() {
  const { state, saveCreds, clearAuth } = await usePostgresAuthState({
    connectionString: process.env.DATABASE_URL,
    session: process.env.SESSION_ID,
  });

  const sock = makeWASocket({ auth: state });
  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async ({ connection, lastDisconnect }) => {
    if (connection === "open") console.log("✅ connected", sock.user?.id);

    if (connection === "close") {
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code === DisconnectReason.loggedOut) {
        await clearAuth(); // unlinked from phone → delete session
      } else {
        start(); // reconnect
      }
    }
  });
}

start();
```

To link a new number, run this repo's auth server (`/pair` or `/qr`) and use the Session ID it sends you.

---

## Safety

- A Session ID / DB credentials = full access to the WhatsApp account. Never share or commit them.
- Never commit `.env` or `serviceAccount*.json`.
- Give cloud keys least privilege (only the bucket/table needed).
- If a secret leaks, rotate it immediately.
- Keep DB tables/collections private; on Supabase enable RLS with no policy (see PostgreSQL doc).
