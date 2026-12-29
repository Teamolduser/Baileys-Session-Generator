# `useS3AuthState` — AWS S3 (and S3-compatible) Auth State (2 variants)

> **Adapters in this file:** `useS3AuthState`, `useS3DbAuthState`
> **Driver:** `@aws-sdk/client-s3` (optional peer — install it yourself: `yarn add @aws-sdk/client-s3`)
> **Key prefix:** `baileys_auth`

Store the WhatsApp session in an S3 bucket. Works with AWS S3, MinIO, Backblaze B2 (S3 API), etc.

---

## Which one should I use?

| Adapter            | Layout                                                           | Notes                                                                            |
| ------------------ | ---------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `useS3AuthState`   | **one object per record**: `<prefix>/<session>/<type>/<id>.json` | Simple; more S3 requests per key write                                           |
| `useS3DbAuthState` | **one database object** `<prefix>/<session>.db.json`             | Batched upload; `flushIntervalMs` (default `0` = upload before `set()` resolves) |

Both return `{ state, saveCreds, clearAuth, close }`.

---

## Quick start

```js
import makeWASocket, { useS3AuthState } from "@teamolduser/khichdi";

const { state, saveCreds, clearAuth, close } = await useS3AuthState({
  bucket: process.env.S3_BUCKET,
  region: process.env.AWS_REGION, // defaults AWS_REGION env or us-east-1
  session: "bot-1",
  prefix: "baileys_auth",
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

```js
// single database object (fewer requests)
import { useS3DbAuthState } from "@teamolduser/khichdi";

const b = await useS3DbAuthState({
  bucket: process.env.S3_BUCKET,
  region: process.env.AWS_REGION,
  session: "bot-1",
  flushIntervalMs: 500, // optional batching window in ms
});
```

MinIO / other S3-compatible:

```js
await useS3AuthState({
  bucket: "wa-auth",
  endpoint: "http://localhost:9000",
  forcePathStyle: true,
  credentials: { accessKeyId: "...", secretAccessKey: "..." },
  session: "bot-1",
});
```

## Options

| Option            | Default                        | Meaning                                            |
| ----------------- | ------------------------------ | -------------------------------------------------- |
| `bucket`          | — **(required)**               | Bucket name                                        |
| `region`          | `AWS_REGION` env / `us-east-1` | AWS region                                         |
| `prefix`          | `baileys_auth`                 | Key prefix                                         |
| `session`         | `default`                      | Session ID / namespace                             |
| `endpoint`        | —                              | Custom endpoint for MinIO / S3-compatible services |
| `forcePathStyle`  | —                              | Needed by MinIO and some S3-compatible services    |
| `credentials`     | SDK default chain              | `{ accessKeyId, secretAccessKey, sessionToken? }`  |
| `client`          | —                              | Existing `S3Client` — adapter does not close it    |
| `flushIntervalMs` | `0` (S3Db only)                | Upload batching window for `keys.set()`            |

Positional: `(bucket)`, `(bucket, session)`.

---

## Account + bucket setup (where to get credentials)

### 1. Create AWS account

1. Go to [console.aws.amazon.com](https://console.aws.amazon.com) → sign up / log in (a card is required; S3 has a free tier but billing is pay-as-you-go).
2. In the top-right region selector choose your region, e.g. `Asia Pacific (Mumbai) ap-south-1`.

### 2. Create the bucket (`S3_BUCKET`)

1. Open **S3** → **Create bucket**.
2. Bucket name: globally unique, e.g. `my-wa-auth-bucket`.
3. Region: same as above (`AWS_REGION`).
4. Keep **Block all public access** ON. Keep ACLs disabled / private.
5. **Create bucket**.

### 3. Create an IAM user + access keys

1. Open **IAM → Users → Create user**.
2. Username e.g. `wa-auth-bot`. No console access needed.
3. **Next → Attach policies directly → Create policy** (or attach a scoped inline policy) for just this bucket:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": [
           "s3:GetObject",
           "s3:PutObject",
           "s3:DeleteObject",
           "s3:ListBucket"
         ],
         "Resource": [
           "arn:aws:s3:::my-wa-auth-bucket",
           "arn:aws:s3:::my-wa-auth-bucket/*"
         ]
       }
     ]
   }
   ```

   For quick testing `AmazonS3FullAccess` also works, but scoped is safer.

4. Create user → open the user → **Security credentials** tab → **Create access key**.
5. Choose **Application running outside AWS** → **Next** → **Create access key**.
6. Copy the **Access key ID** and **Secret access key** (secret shown only once).

### 4. `.env`

```env
S3_BUCKET=my-wa-auth-bucket
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
```

The SDK's default provider chain automatically reads `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` — you don't have to pass `credentials` unless you want explicit keys.

Install the optional peer first:

```bash
yarn add @aws-sdk/client-s3
```

## Using with your bot

```js
const { state, saveCreds } = await useS3AuthState({
  bucket: process.env.S3_BUCKET,
  region: process.env.AWS_REGION,
  session: process.env.SESSION_ID,
});
```

## Common errors

| Error                                          | Fix                                                   |
| ---------------------------------------------- | ----------------------------------------------------- |
| `Cannot find package '@aws-sdk/client-s3'`     | `yarn add @aws-sdk/client-s3`                         |
| `AccessDenied` / `403`                         | IAM policy missing Get/Put/Delete/List for the bucket |
| `NoSuchBucket`                                 | Bucket name typo or wrong `region`                    |
| `InvalidAccessKeyId` / `SignatureDoesNotMatch` | Wrong keys or secret; regenerate access key           |
| MinIO `path-style` errors                      | Pass `endpoint` + `forcePathStyle: true`              |
