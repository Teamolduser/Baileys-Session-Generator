# Firebase Auth State (`useFirebaseAuthState` / `useFirestoreAuthState` / `useFirebaseDataConnectAuthState`)

> **Adapters in this file:**
> - `useFirebaseAuthState` — Firebase Realtime Database
> - `useFirestoreAuthState` — Cloud Firestore
> - `useFirebaseDataConnectAuthState` — Firebase Data Connect (GraphQL, advanced)
>
> **Driver:** `firebase-admin` for RTDB + Firestore (`yarn add firebase-admin`); Data Connect uses plain `fetch`
> **Prefix:** `baileys_auth`

All three are grouped here because they share the same Firebase project + service-account setup.

---

## Quick start

### Realtime Database — `useFirebaseAuthState`

```js
import makeWASocket, { useFirebaseAuthState } from "@teamolduser/khichdi";

const { state, saveCreds, clearAuth, close } = await useFirebaseAuthState({
  databaseURL: process.env.FIREBASE_DATABASE_URL,
  serviceAccount: "./serviceAccount.json", // path or parsed object
  session: "bot-1",
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

Options: `databaseURL` (`https://<project>-default-rtdb.<region>.firebasedatabase.app`), `serviceAccount` (file path or object), `credential` (firebase-admin credential — takes precedence over `serviceAccount`), `app` / `database` (your own handles — not closed), `projectId`, `prefix` (`baileys_auth`), `session` (`default`).

### Firestore — `useFirestoreAuthState`

```js
import { useFirestoreAuthState } from "@teamolduser/khichdi";

const a = await useFirestoreAuthState({
  projectId: process.env.FIREBASE_PROJECT_ID,
  serviceAccount: "./serviceAccount.json",
  session: "bot-1",
  // databaseId: "my-db", // only for named (non-default) Firestore DB
});
```

Options: `projectId`, `serviceAccount`, `credential`, `app` / `firestore` (not closed), `databaseId` (named DB), `prefix`, `session`.

### Data Connect — `useFirebaseDataConnectAuthState` (advanced)

Try the other two first. This adapter talks to a generated GraphQL connector.

```js
import { useFirebaseDataConnectAuthState } from "@teamolduser/khichdi";

const a = await useFirebaseDataConnectAuthState({
  endpoint:
    "https://firebasedataconnect.googleapis.com/v1/projects/<project>/locations/<loc>/services/<service>/connectors/<connector>",
  accessToken: () => getAccessToken(), // string or sync/async function, refreshed each request
  table: "BaileysAuth", // generated GraphQL type
  sessionColumn: "session", // if one table serves multiple bots
  session: "bot-1",
  // authorizedFetch: myFetch, // alternative to accessToken
  // operations: { readOne, readMany, upsert, deleteOne, listAll, clearAll }
});
```

For testing, get a token with `gcloud auth print-access-token` (valid ~1 hour). Your connector needs a `BaileysAuth` type plus `<table>_insert/_update/_delete` operations; override names with `operations` if yours differ.

---

## Project + account setup (shared)

### 1. Create Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com) → sign in with Google.
2. **Add project** → project name → Google Analytics optional → **Create project**.
3. Note your **Project ID**: ⚙️ **Project settings → General → Project ID** → `FIREBASE_PROJECT_ID`.

### 2. Generate service account key (one-time, for RTDB + Firestore)

1. ⚙️ **Project settings → Service accounts**.
2. Click **Generate new private key** → confirm → a JSON file downloads.
3. Rename it to `serviceAccount.json` and place it in your bot directory.
4. This file has **full admin access to your whole Firebase project** — never commit it. Add `serviceAccount*.json` to `.gitignore` and keep it in a secret/volume on hosting.

Install the peer:

```bash
yarn add firebase-admin
```

### 3A. Realtime Database setup (`FIREBASE_DATABASE_URL`)

1. Left menu → **Build → Realtime Database → Create Database**.
2. Choose a location (e.g. `asia-southeast1`) → start in **Locked mode**.
3. After creation the page shows the URL:

   ```
   https://<project-id>-default-rtdb.<region>.firebasedatabase.app
   ```

4. Copy it → `FIREBASE_DATABASE_URL` in `.env`.
5. Security rules: the Admin SDK bypasses rules, so locked mode is fine for the bot. Keep public read/write off.

### 3B. Firestore setup (`FIREBASE_PROJECT_ID`)

1. Left menu → **Build → Firestore Database → Create database**.
2. Choose **Production mode** (or locked mode) and a location → **Enable**.
3. Use `projectId` from step 1 (`FIREBASE_PROJECT_ID`) — that's the "URL". No connection string needed.
4. For a named database instead of `(default)`, pass `databaseId` with that database's ID.
5. Admin SDK bypasses Firestore rules; keep rules locked.

### 4. `.env`

```env
FIREBASE_PROJECT_ID=my-wa-bot
FIREBASE_DATABASE_URL=https://my-wa-bot-default-rtdb.asia-southeast1.firebasedatabase.app
```

```js
// pass the key path (recommended) — not the JSON contents in env
serviceAccount: "./serviceAccount.json",
```

> The `prefix` defaults to `baileys_auth` and is created automatically in RTDB/Firestore.

## Using with your bot

```js
const { state, saveCreds } = await useFirebaseAuthState({
  databaseURL: process.env.FIREBASE_DATABASE_URL,
  serviceAccount: "./serviceAccount.json",
  session: process.env.SESSION_ID,
});
```

## Common errors

| Error                                        | Fix                                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------------------- |
| `Cannot find package 'firebase-admin'`       | `yarn add firebase-admin`                                                             |
| `needs a databaseURL (or an existing database)` | Set `FIREBASE_DATABASE_URL` from the RTDB page                                     |
| `needs a projectId (or an existing firestore)` | Set `FIREBASE_PROJECT_ID` from Project Settings                                    |
| `ENOENT: serviceAccount.json`                | Wrong relative path or file not on host — mount it as a secret/volume                 |
| `PERMISSION_DENIED` / `403`                  | Service account key from wrong project, or API disabled in Google Cloud                |
| `5 NOT_FOUND` creating database              | Enable Realtime Database / Firestore in the Firebase console first                    |
