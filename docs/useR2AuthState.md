# `useR2AuthState` — Cloudflare R2 Auth State (2 variants)

> **Adapters in this file:** `useR2AuthState`, `useR2DbAuthState`
> **Driver:** `@aws-sdk/client-s3` (optional peer — install: `yarn add @aws-sdk/client-s3`)
> **Key prefix:** `baileys_auth`

Cloudflare R2 is S3-compatible object storage with a free tier. The endpoint is built from your Cloudflare `accountId` (`https://<accountId>.r2.cloudflarestorage.com`), or pass an explicit `endpoint` for Backblaze B2 / other S3-compatible services.

---

## Which one should I use?

| Adapter            | Layout                                               | Notes                                    |
| ------------------ | ---------------------------------------------------- | ---------------------------------------- |
| `useR2AuthState`   | **one object per record**                            | Simple                                   |
| `useR2DbAuthState` | **one database object** `<prefix>/<session>.db.json` | Batched upload; `flushIntervalMs` option |

Both return `{ state, saveCreds, clearAuth, close }`.

---

## Quick start

```js
import makeWASocket, { useR2AuthState } from "@teamolduser/khichdi";

const { state, saveCreds, clearAuth, close } = await useR2AuthState({
  bucket: process.env.R2_BUCKET,
  accountId: process.env.R2_ACCOUNT_ID,
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  session: "bot-1",
  prefix: "baileys_auth",
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

> ⚠️ The adapter does **not** read `R2_*` environment variables automatically. Pass `accessKeyId`, `secretAccessKey` and `accountId` as options (or pass `endpoint` and use the SDK default credential chain).

```js
// single database object
import { useR2DbAuthState } from "@teamolduser/khichdi";

const b = await useR2DbAuthState({
  bucket: process.env.R2_BUCKET,
  accountId: process.env.R2_ACCOUNT_ID,
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  session: "bot-1",
});
```

## Options

| Option            | Default           | Meaning                                                             |
| ----------------- | ----------------- | ------------------------------------------------------------------- |
| `bucket`          | — **(required)**  | R2 bucket name                                                      |
| `accountId`       | —                 | Cloudflare account ID (builds default endpoint)                     |
| `endpoint`        | derived           | Explicit endpoint (B2 / other S3-compatible); overrides `accountId` |
| `accessKeyId`     | SDK default chain | R2 access key ID                                                    |
| `secretAccessKey` | SDK default chain | R2 secret access key                                                |
| `sessionToken`    | —                 | Temporary credential session token                                  |
| `prefix`          | `baileys_auth`    | Key prefix                                                          |
| `session`         | `default`         | Session ID / namespace                                              |
| `forcePathStyle`  | —                 | Path-style addressing                                               |
| `client`          | —                 | Existing `S3Client` — adapter does not close it                     |
| `flushIntervalMs` | `0` (R2Db only)   | Upload batching window                                              |

You need either `accountId` or an explicit `endpoint`.

Positional: `(bucket)`, `(bucket, session)`.

---

## Account + bucket setup (where to get credentials)

### 1. Activate R2

1. Go to [dash.cloudflare.com](https://dash.cloudflare.com) → log in / sign up.
2. Left menu → **R2 Object Storage**.
3. First time: **Enable R2** (accept terms; a card may be requested depending on current plan — free tier includes storage + operations).

### 2. Create bucket (`R2_BUCKET`)

1. **Create bucket** → name e.g. `wa-auth` → location (auto) → **Create**.
2. Keep it **private**.

### 3. Get `R2_ACCOUNT_ID`

- On the R2 overview page → right side **Account details → Account ID** (32-char hex).
- Or from dashboard URL `dash.cloudflare.com/<account-id>/r2/...`.

### 4. Create R2 API token keys

1. On the R2 overview page → **Manage R2 API Tokens** (or **API Tokens → Create API token**).
2. **Create API token**:
   - Token name: e.g. `wa-auth-rw`
   - Permissions: **Object Read & Write**
   - Specify bucket: choose your `wa-auth` bucket (least privilege)
   - TTL: forever or a chosen expiry
3. Create → you get:
   - **Access Key ID** → `R2_ACCESS_KEY_ID`
   - **Secret Access Key** → `R2_SECRET_ACCESS_KEY` (shown once)
   - Endpoint info (optional; adapter builds it from accountId).

### 5. `.env`

```env
R2_BUCKET=wa-auth
R2_ACCOUNT_ID=0123456789abcdef0123456789abcdef
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
```

Install optional peer:

```bash
yarn add @aws-sdk/client-s3
```

## Using with your bot

```js
const { state, saveCreds } = await useR2AuthState({
  bucket: process.env.R2_BUCKET,
  accountId: process.env.R2_ACCOUNT_ID,
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  session: process.env.SESSION_ID,
});
```

## Common errors

| Error                                        | Fix                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------- |
| `needs an accountId or an explicit endpoint` | Pass `accountId` or `endpoint`                                      |
| `Cannot find package '@aws-sdk/client-s3'`   | `yarn add @aws-sdk/client-s3`                                       |
| `403` / `AccessDenied`                       | Token missing Object Read & Write or wrong bucket scope             |
| `InvalidAccessKeyId`                         | Wrong R2 access key; create a new API token                         |
| Forgot env vars passed                       | Adapter doesn't auto-read `R2_*` env vars — pass options explicitly |
