# Auth Systems — Usage Guide (Web UI + Bot)

This guide explains how to use every **Auth System** available in the Baileys Session Generator web UI — both to generate a Session ID in the browser and to read that same session from your bot with `@teamolduser/khichdi`.

> New to the server? Start with the [README Quick start](../README.md#-quick-start).

---

## 1. Generate a Session ID in the web UI

1. Start the auth server (`yarn start` or `yarn start:env`) and open **http://localhost:8000/**.
2. In **Auth System**, pick the storage you want:
   - **`Default (from server)`** — uses whatever the server was configured with (`AUTH_ADAPTER` / `DATABASE_URL`). **No Database URL is needed.**
   - **Any other option** — uses that khichdi adapter for this request.
3. If you picked a **database or cloud** auth system, paste its **Database URL** into the field below the dropdown. The field hint shows the expected format. Without it, the request does not continue.
   - Local/file options (SQLite, Single File, Multi File, NeDB…) don't need a Database URL.
   - If a Database URL is filled, you must select an Auth System first (it can't be left on Default).
4. Pair WhatsApp (Pair Code or QR Scanner). You can also set a custom Session ID.
5. Once linked, copy the **Session ID** (shown in the UI with tap-to-copy, and also sent to your WhatsApp Saved Messages as an interactive message with a **📋 Copy Session ID** button — pick the builder with the **Message Builder** selector: `v1` native copy / `v2` legacy buttons).

> **Important:** The bot must use the **same auth adapter / database / bucket / file** and the **same `session` value** as the auth server. That's what lets the bot read the session created here.

---

## 2. Read the session in your bot

Install khichdi in your bot and pass the Session ID as `session`:

```js
import makeWASocket from "@teamolduser/khichdi";

const SESSION_ID = process.env.SESSION_ID; // e.g. "session_Xk3..." or "my-bot-01"

// Pick the SAME adapter as the web UI / server and pass `session: SESSION_ID`
const auth = await; /* adapter call — see below */

const { state, saveCreds } = auth;
const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds); // ⚠️ required
```

The snippets below show the full `auth` call for each Auth System.

---

## 3. Quick reference

| UI Auth System            | khichdi adapter                   | Database URL required?                  | Server env fallback                                                             | Adapter doc                                                  |
| ------------------------- | --------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| SQLite                    | `useSqliteAuthState2`             | No                                      | `SQLITE_PATH` / `AUTH_DB_PATH`                                                  | [useSQLiteAuthState.md](./useSQLiteAuthState.md)             |
| SQLite (Baileys)          | `useSqliteAuthStateBaileys`       | No                                      | `SQLITE_PATH` / `AUTH_DB_PATH`                                                  | [useSQLiteAuthState.md](./useSQLiteAuthState.md)             |
| SQLite (Legacy)           | `useSqliteAuthState`              | No                                      | `SQLITE_PATH` / `AUTH_DB_PATH`                                                  | [useSQLiteAuthState.md](./useSQLiteAuthState.md)             |
| Single File               | `useSingleFileAuthState`          | No                                      | `AUTH_FILE`                                                                     | [useSingleFileAuthState.md](./useSingleFileAuthState.md)     |
| Single File (Legacy)      | `useSingleFileAuthStateLegacy`    | No                                      | `AUTH_FILE`                                                                     | [useSingleFileAuthState.md](./useSingleFileAuthState.md)     |
| Multi File                | `useMultiFileAuthState`           | No                                      | `AUTH_DIR`                                                                      | [useMultiFileAuthState.md](./useMultiFileAuthState.md)       |
| NeDB                      | `useNedbAuthState`                | No                                      | `NEDB_PATH`                                                                     | [useNedbAuthState.md](./useNedbAuthState.md)                 |
| PostgreSQL                | `usePostgresAuthState`            | Yes (`postgres://` / `postgresql://`)   | `DATABASE_URL`                                                                  | [usePostgresAuthState.md](./usePostgresAuthState.md)         |
| MySQL / MariaDB           | `useMySQLAuthState`               | Yes (`mysql://` / `mariadb://`)         | `MYSQL_URI`                                                                     | [useMySQLAuthState.md](./useMySQLAuthState.md)               |
| MongoDB                   | `useMongoAuthState2`              | Yes (`mongodb://` / `mongodb+srv://`)   | `MONGODB_URI`                                                                   | [useMongoAuthState.md](./useMongoAuthState.md)               |
| MongoDB (File)            | `useMongoFileAuthState`           | Yes (`mongodb://` / `mongodb+srv://`)   | `MONGODB_URI`                                                                   | [useMongoAuthState.md](./useMongoAuthState.md)               |
| MongoDB (Auto)            | `useMongoAuthState`               | Yes (`mongodb://` / `mongodb+srv://`)   | `MONGODB_URI`                                                                   | [useMongoAuthState.md](./useMongoAuthState.md)               |
| Redis                     | `useRedisAuthState`               | Yes (`redis://` / `rediss://`)          | `REDIS_URL`                                                                     | [useRedisAuthState.md](./useRedisAuthState.md)               |
| Redis (node-redis)        | `useRedisAuthState2`              | Yes (`redis://` / `rediss://`)          | `REDIS_URL`                                                                     | [useRedisAuthState.md](./useRedisAuthState.md)               |
| Turso (libSQL)            | `useTursoAuthState`               | Yes (`libsql://` / `https://`)          | `TURSO_URL` + `TURSO_AUTH_TOKEN`                                                | [useTursoAuthState.md](./useTursoAuthState.md)               |
| NekoDB                    | `useNekoDBAuth`                   | Yes (`nekodb://user:pass@host`)         | `NEKODB_URL` or `NEKODB_HOST` + credentials                                     | [useNekoDBAuth.md](./useNekoDBAuth.md)                       |
| Cloudflare D1             | `useD1AuthState`                  | Yes (`d1://...`)                        | `D1_URL` or `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` + `D1_DATABASE_ID` | [useD1AuthState.md](./useD1AuthState.md)                     |
| AWS DynamoDB              | `useDynamoDBAuthState`            | Yes (`dynamodb://...`)                  | `DYNAMODB_TABLE` + `AWS_REGION`                                                 | [useDynamoDBAuthState.md](./useDynamoDBAuthState.md)         |
| AWS S3                    | `useS3AuthState`                  | Yes (`s3://...`)                        | `S3_BUCKET` + `AWS_REGION`                                                      | [useS3AuthState.md](./useS3AuthState.md)                     |
| AWS S3 (Single DB)        | `useS3DbAuthState`                | Yes (`s3://...`)                        | `S3_BUCKET` + `AWS_REGION`                                                      | [useS3AuthState.md](./useS3AuthState.md)                     |
| Cloudflare R2             | `useR2AuthState`                  | Yes (`r2://...`)                        | `R2_BUCKET` + `R2_ACCOUNT_ID`                                                   | [useR2AuthState.md](./useR2AuthState.md)                     |
| Cloudflare R2 (Single DB) | `useR2DbAuthState`                | Yes (`r2://...`)                        | `R2_BUCKET` + `R2_ACCOUNT_ID`                                                   | [useR2AuthState.md](./useR2AuthState.md)                     |
| Firebase Realtime DB      | `useFirebaseAuthState`            | Yes (`https://...firebasedatabase.app`) | `FIREBASE_DATABASE_URL`                                                         | [useFirebaseAuthState.md](./useFirebaseAuthState.md)         |
| Cloud Firestore           | `useFirestoreAuthState`           | Yes (`firestore://<projectId>`)         | `FIREBASE_PROJECT_ID`                                                           | [useFirebaseAuthState.md](./useFirebaseAuthState.md)         |
| Firebase Data Connect     | `useFirebaseDataConnectAuthState` | Yes (connector `https://...` URL)       | `FIREBASE_DATACONNECT_ENDPOINT` + token                                         | [useFirebaseAuthState.md](./useFirebaseAuthState.md)         |
| cache-manager (Redis)     | `useCacheManagerAuthState`        | Yes (`redis://` / `rediss://`)          | `CACHE_MANAGER_URL` / `REDIS_URL`                                               | [useCacheManagerAuthState.md](./useCacheManagerAuthState.md) |

Full URL format table: [README — Database URL formats for the UI selector](../README.md#database-url-formats-for-the-ui-selector).

---

## 4. Local / file auth systems (no Database URL)

> On ephemeral hosts (Railway/Koyeb/Heroku without a volume), local files disappear on redeploy. Use a database/cloud adapter there.

### SQLite

- **UI:** select **SQLite**.
- **Server env:** `SQLITE_PATH` or `AUTH_DB_PATH` (default `auth_info/auth.db`).
- **File path:** must be on a persistent volume and visible to your bot.

```js
import makeWASocket, { useSqliteAuthState2 } from "@teamolduser/khichdi";

const { state, saveCreds } = await useSqliteAuthState2({
  dbPath: "/data/auth.db",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### SQLite (Baileys)

- **UI:** select **SQLite (Baileys)**.
- **Server env:** `SQLITE_PATH` / `AUTH_DB_PATH` (default `auth_info/auth.db`).
- **Note:** khichdi 1.4.0's `useSqliteAuthStateBaileys` has **no `session` namespace** — one DB file = one session. Use a separate file per bot.

```js
import makeWASocket, { useSqliteAuthStateBaileys } from "@teamolduser/khichdi";

const { state, saveCreds } = await useSqliteAuthStateBaileys({
  dbPath: "/data/auth-baileys.db",
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### SQLite (Legacy)

- **UI:** select **SQLite (Legacy)**.
- **Server env:** `SQLITE_PATH` / `AUTH_DB_PATH` (default `auth_info/auth.db`).
- **Note:** `useSqliteAuthState` has no `session` and no `clearAuth`/`close`. Single-session use only.

```js
import makeWASocket, { useSqliteAuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useSqliteAuthState({
  dbPath: "/data/auth-legacy.db",
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### Single File

- **UI:** select **Single File**.
- **Server env:** `AUTH_FILE` (default `auth_info/auth.json`).

```js
import makeWASocket, { useSingleFileAuthState } from "@teamolduser/khichdi";

const { state, saveCreds, flush } = await useSingleFileAuthState({
  filename: "/data/auth.json",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);

// optional: force the 3s debounced write immediately before shutdown
await flush();
```

### Single File (Legacy)

- **UI:** select **Single File (Legacy)**.
- **Server env:** `AUTH_FILE` (default `auth_info/auth.json`).
- **Note:** deprecated; synchronous writes and **no `session` namespace**. Don't use in production.

```js
import makeWASocket, {
  useSingleFileAuthStateLegacy,
} from "@teamolduser/khichdi";

const { state, saveState } = useSingleFileAuthStateLegacy(
  "/data/auth-legacy.json",
);

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveState);
```

### Multi File

- **UI:** select **Multi File**.
- **Server env:** `AUTH_DIR` (default `auth_info`).
- Files for a session live in `<AUTH_DIR>/<session>/`.

```js
import makeWASocket, { useMultiFileAuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useMultiFileAuthState({
  foldername: "/data/auth_info",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### NeDB

- **UI:** select **NeDB**.
- **Server env:** `NEDB_PATH` (default `auth_info/auth.nedb`).

```js
import makeWASocket, { useNedbAuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useNedbAuthState({
  filename: "/data/auth.nedb",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

---

## 5. Database auth systems (Database URL required)

URL-encode credentials if they contain special characters (`@`, `:`, `/`, `#`, `?`). Optional server env vars like `POSTGRES_TABLE`, `MYSQL_TABLE`, `REDIS_PREFIX` (default `baileys_auth`) control the table/key prefix; use the same values in your bot.

### PostgreSQL

- **UI Database URL:** `postgres://user:pass@host:5432/db` (or `postgresql://...`)
- **Server env:** `DATABASE_URL` (optional `POSTGRES_TABLE`)

```js
import makeWASocket, { usePostgresAuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await usePostgresAuthState({
  connectionString: process.env.DATABASE_URL,
  table: process.env.POSTGRES_TABLE || "baileys_auth",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### MySQL / MariaDB

- **UI Database URL:** `mysql://user:pass@host:3306/db` (or `mariadb://...`)
- **Server env:** `MYSQL_URI` (optional `MYSQL_TABLE`)

```js
import makeWASocket, { useMySQLAuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useMySQLAuthState({
  uri: process.env.MYSQL_URI,
  table: process.env.MYSQL_TABLE || "baileys_auth",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### MongoDB (3 variants)

- **UI Database URL:** `mongodb://user:pass@host:27017/db` (or `mongodb+srv://...`)
- **Server env:** `MONGODB_URI` (optional `MONGODB_DB`, `MONGODB_COLLECTION`, default collection `baileys_auth`)
- **UI options:**
  - **MongoDB** → `useMongoAuthState2` (recommended, full lifecycle)
  - **MongoDB (File)** → `useMongoFileAuthState` (you pass a connected collection)
  - **MongoDB (Auto)** → `useMongoAuthState` (delegates URI to `useMongoAuthState2`)

```js
// MongoDB / MongoDB (Auto)
import makeWASocket, { useMongoAuthState2 } from "@teamolduser/khichdi";

const { state, saveCreds } = await useMongoAuthState2({
  uri: process.env.MONGODB_URI,
  dbName: process.env.MONGODB_DB || undefined,
  collectionName: process.env.MONGODB_COLLECTION || "baileys_auth",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

```js
// MongoDB (File) — bring your own connected collection
import { MongoClient } from "mongodb";
import makeWASocket, { useMongoFileAuthState } from "@teamolduser/khichdi";

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const collection = client
  .db(process.env.MONGODB_DB || undefined)
  .collection(process.env.MONGODB_COLLECTION || "baileys_auth");

const { state, saveCreds } = await useMongoFileAuthState({
  collection,
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### Redis (2 variants)

- **UI Database URL:** `redis://user:pass@host:6379` (or `rediss://...`)
- **Server env:** `REDIS_URL` (optional `REDIS_PREFIX`, default `baileys_auth`)
- **UI options:**
  - **Redis** → `useRedisAuthState` (`ioredis` preferred)
  - **Redis (node-redis)** → `useRedisAuthState2` (`redis` v4+)

```js
// Redis
import makeWASocket, { useRedisAuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useRedisAuthState({
  uri: process.env.REDIS_URL,
  prefix: process.env.REDIS_PREFIX || "baileys_auth",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

```js
// Redis (node-redis)
import makeWASocket, { useRedisAuthState2 } from "@teamolduser/khichdi";

const { state, saveCreds } = await useRedisAuthState2({
  url: process.env.REDIS_URL,
  prefix: process.env.REDIS_PREFIX || "baileys_auth",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### Turso (libSQL)

- **UI Database URL:** `libsql://<db>.turso.io` or `https://...` (auth token comes from server env `TURSO_AUTH_TOKEN`)
- **Server env:** `TURSO_URL` + `TURSO_AUTH_TOKEN` (optional `TURSO_TABLE`), or local file via `TURSO_PATH`

```js
import makeWASocket, { useTursoAuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useTursoAuthState({
  url: process.env.TURSO_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
  table: process.env.TURSO_TABLE || "baileys_auth",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### NekoDB

- **UI Database URL:** `nekodb://username:password@host`
- **Server env:** `NEKODB_URL` or `NEKODB_HOST` + `NEKODB_USERNAME` + `NEKODB_PASSWORD` (optional `NEKODB_COLLECTION`, default `baileys_auth`)

```js
import NekoDB from "@nekodb/client";
import makeWASocket, { useNekoDBAuth } from "@teamolduser/khichdi";

const db = new NekoDB({
  host: process.env.NEKODB_HOST,
  username: process.env.NEKODB_USERNAME,
  password: process.env.NEKODB_PASSWORD,
});

const { state, saveCreds } = await useNekoDBAuth({
  db,
  collectionName: process.env.NEKODB_COLLECTION || "baileys_auth",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### cache-manager (Redis)

- **UI Database URL:** `redis://user:pass@host:6379` (or `rediss://...`)
- **Server env:** `CACHE_MANAGER_URL` or `REDIS_URL`
- The server uses a `cache-manager-ioredis-yet` Redis store. Your bot should use the same store type and same Redis URL.

```js
import { redisStore } from "cache-manager-ioredis-yet";
import makeWASocket, { useCacheManagerAuthState } from "@teamolduser/khichdi";

const store = await redisStore({ url: process.env.REDIS_URL });

const { state, saveCreds } = await useCacheManagerAuthState({
  store,
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

---

## 6. Cloud auth systems (Database URL required)

Cloud credentials come from the Database URL and/or server env vars (see each section). The bot needs the same bucket/table/project and same `session`.

### Cloudflare D1

- **UI Database URL:** `d1://<accountId>:<apiToken>@<databaseId>` (or `d1://<accountId>/<databaseId>?apiToken=...`)
- **Server env:** `D1_URL`, or `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` + `D1_DATABASE_ID` (optional `D1_TABLE`)
- The table is created automatically. For Workers binding use the adapter directly with `{ binding: env.DB }`.

```js
import makeWASocket, { useD1AuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useD1AuthState({
  accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
  apiToken: process.env.CLOUDFLARE_API_TOKEN,
  databaseId: process.env.D1_DATABASE_ID,
  table: process.env.D1_TABLE || "baileys_auth",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### AWS DynamoDB

- **UI Database URL:** `dynamodb://<accessKeyId>:<secretAccessKey>@<region>/<table>` (or `dynamodb://<region>/<table>?accessKeyId=...&secretAccessKey=...`)
- **Server env:** `DYNAMODB_TABLE` + `AWS_REGION` + AWS credentials (optional `DYNAMODB_PREFIX`, `DYNAMODB_ENDPOINT`)
- Create the table once with partition key `pk` (String) and sort key `sk` (String); the adapter does not create it.

```js
import makeWASocket, { useDynamoDBAuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useDynamoDBAuthState({
  table: process.env.DYNAMODB_TABLE,
  region: process.env.AWS_REGION,
  prefix: process.env.DYNAMODB_PREFIX || "baileys_auth",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### AWS S3 / S3 (Single DB)

- **UI Database URL:** `s3://<accessKeyId>:<secretAccessKey>@<bucket>?region=<region>`
  - Query params supported: `region`, `endpoint`, `forcePathStyle`, `prefix`, `flushIntervalMs`, `accessKeyId`, `secretAccessKey`, `sessionToken`.
  - Omit credentials from the URL to use AWS env / default chain (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`).
- **Server env:** `S3_BUCKET` + `AWS_REGION` (optional `S3_ENDPOINT`, `S3_PREFIX`, `S3_FLUSH_INTERVAL_MS`)
- **UI options:** **AWS S3** = one object per record (`useS3AuthState`); **AWS S3 (Single DB)** = one DB object (`useS3DbAuthState`).

```js
import makeWASocket, { useS3AuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useS3AuthState({
  bucket: process.env.S3_BUCKET,
  region: process.env.AWS_REGION,
  prefix: process.env.S3_PREFIX || "baileys_auth",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);

// For S3 (Single DB), import useS3DbAuthState instead and pass the same options.
```

### Cloudflare R2 / R2 (Single DB)

- **UI Database URL:** `r2://<accountId>:<accessKeyId>:<secretAccessKey>@<bucket>`
  - Alternative with query params: `r2://<bucket>?accountId=...&accessKeyId=...&secretAccessKey=...`
  - Query params supported: `accountId`, `accessKeyId`, `secretAccessKey`, `sessionToken`, `endpoint`, `forcePathStyle`, `prefix`, `flushIntervalMs`.
- **Server env:** `R2_BUCKET` + `R2_ACCOUNT_ID` (or `R2_ENDPOINT`) + `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` (optional `R2_PREFIX`, `R2_FLUSH_INTERVAL_MS`)
- **UI options:** **Cloudflare R2** (`useR2AuthState`) or **Cloudflare R2 (Single DB)** (`useR2DbAuthState`).

```js
import makeWASocket, { useR2AuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useR2AuthState({
  bucket: process.env.R2_BUCKET,
  accountId: process.env.R2_ACCOUNT_ID,
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  prefix: process.env.R2_PREFIX || "baileys_auth",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);

// For R2 (Single DB), import useR2DbAuthState instead and pass the same options.
```

### Firebase Realtime Database

- **UI Database URL:** `https://<project>-default-rtdb.<region>.firebasedatabase.app`
- **Server env:** `FIREBASE_DATABASE_URL` (optional `FIREBASE_SERVICE_ACCOUNT`, `FIREBASE_PROJECT_ID`, `FIREBASE_PREFIX`)
- Set `FIREBASE_SERVICE_ACCOUNT=/path/to/serviceAccount.json` for the server; the bot passes the same service account file.

```js
import makeWASocket, { useFirebaseAuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useFirebaseAuthState({
  databaseURL: process.env.FIREBASE_DATABASE_URL,
  serviceAccount:
    process.env.FIREBASE_SERVICE_ACCOUNT || "./serviceAccount.json",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### Cloud Firestore

- **UI Database URL:** `firestore://<projectId>` (or `firebase://<projectId>`); optional `?databaseId=<named-db>`
- **Server env:** `FIREBASE_PROJECT_ID` (optional `FIREBASE_SERVICE_ACCOUNT`, `FIRESTORE_DATABASE_ID`, `FIREBASE_PREFIX`)

```js
import makeWASocket, { useFirestoreAuthState } from "@teamolduser/khichdi";

const { state, saveCreds } = await useFirestoreAuthState({
  projectId: process.env.FIREBASE_PROJECT_ID,
  serviceAccount:
    process.env.FIREBASE_SERVICE_ACCOUNT || "./serviceAccount.json",
  databaseId: process.env.FIRESTORE_DATABASE_ID || undefined,
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

### Firebase Data Connect

- **UI Database URL:** `https://firebasedataconnect.googleapis.com/v1/projects/.../connectors/...?accessToken=<token>`
- **Server env:** `FIREBASE_DATACONNECT_ENDPOINT` + `FIREBASE_DATACONNECT_ACCESS_TOKEN` (optional `FIREBASE_DATACONNECT_TABLE`, `FIREBASE_DATACONNECT_SESSION_COLUMN`)
- Tokens expire; for a long-running bot pass a refresh function as `accessToken`.

```js
import makeWASocket, {
  useFirebaseDataConnectAuthState,
} from "@teamolduser/khichdi";

const { state, saveCreds } = await useFirebaseDataConnectAuthState({
  endpoint: process.env.FIREBASE_DATACONNECT_ENDPOINT,
  accessToken: async () => getFreshGoogleAccessToken(),
  table: process.env.FIREBASE_DATACONNECT_TABLE || "BaileysAuth",
  sessionColumn: process.env.FIREBASE_DATACONNECT_SESSION_COLUMN || "session",
  session: process.env.SESSION_ID,
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

---

## 7. Common mistakes

| Problem                                              | Fix                                                                                                                               |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Bot says session not registered / asks to pair again | Bot is using a different adapter, different DB/file/bucket/prefix, or a different `session` value than the web UI                 |
| `Database URL is required ...` in UI                 | Select a DB/cloud auth system and fill the Database URL (or switch to a local adapter)                                            |
| `databaseUrl must start with ...`                    | Use the URL format shown in the hint for that Auth System                                                                         |
| `AUTH_ADAPTER=... needs ...` on server start         | Set the required env vars for the server's chosen adapter, or use `AUTH_ADAPTER=auto`                                             |
| Cloud adapter connects but auth fails                | Check credentials, bucket/table/project name, permissions, and optional env vars (e.g. `S3_ENDPOINT`, `FIREBASE_SERVICE_ACCOUNT`) |
| Session lost after restart                           | Local file/SQLite/NeDB on ephemeral disk, or Redis without persistence — use a persistent volume or hosted DB                     |
| SQLite (Baileys/Legacy) mixed sessions               | Those adapters have no `session` namespace in khichdi 1.4.0; use one DB file per session or pick SQLite (v2) / another adapter    |
