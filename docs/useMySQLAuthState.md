# `useMySQLAuthState` — MySQL / MariaDB Auth State

> **Adapter:** `useMySQLAuthState`
> **Driver:** `mysql2` (ships with `@teamolduser/khichdi`)
> **Table:** `baileys_auth` (created automatically)

Stores the WhatsApp creds + Signal keys in a MySQL/MariaDB table. Good choice if your host already gives you MySQL (Railway, Aiven, shared hosting, local XAMPP/LAMP).

---

## Quick start

```js
import makeWASocket, { useMySQLAuthState } from "@teamolduser/khichdi";

const { state, saveCreds, clearAuth, close } = await useMySQLAuthState({
  uri: process.env.MYSQL_URI,
  table: "baileys_auth",
  session: "bot-1",
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

Positional forms:

```js
await useMySQLAuthState("mysql://user:pass@host:3306/mydb");
await useMySQLAuthState("mysql://user:pass@host:3306/mydb", "baileys_auth", "bot-1");
```

## Options

| Option             | Default                   | Meaning                                         |
| ------------------ | ------------------------- | ----------------------------------------------- |
| `uri` / `url`      | —                         | MySQL connection URI                            |
| `pool`             | —                         | Your own `mysql2/promise` pool (not closed)     |
| `config`           | —                         | `mysql2` pool config (when no pool/URI passed)  |
| `table`            | `baileys_auth`            | Table name — plain identifier only              |
| `session`          | `default`                 | Session ID / namespace inside the table         |

The table is created automatically with:

```sql
CREATE TABLE IF NOT EXISTS baileys_auth (
  session VARCHAR(128) NOT NULL,
  type    VARCHAR(128) NOT NULL,
  id      VARCHAR(255) NOT NULL,
  value   LONGTEXT NOT NULL,
  PRIMARY KEY (session, type, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## Account + database setup (where to get `MYSQL_URI`)

URL format: `mysql://USER:PASSWORD@HOST:3306/DBNAME` (URL-encode special password characters).

### Option A — Local / VPS (free)

```bash
sudo apt install mysql-server
sudo mysql
```

```sql
CREATE DATABASE mydb;
CREATE USER 'bot'@'%' IDENTIFIED BY 'strong-password';
GRANT ALL ON mydb.* TO 'bot'@'%';
FLUSH PRIVILEGES;
```

```env
MYSQL_URI=mysql://bot:strong-password@localhost:3306/mydb
```

### Option B — Railway

1. Open your Railway project → **New → Database → MySQL**.
2. Open the MySQL service → **Variables**.
3. Copy `MYSQL_URL` (or build the URL from host/port/user/password/database if only separate variables are shown).
4. Put it in `.env` as `MYSQL_URI`. Railway's internal host works inside Railway; for external access enable the public networking URL.

### Option C — Aiven

1. Go to [aiven.io](https://aiven.io) → sign up (free-plan availability changes — check pricing).
2. Create a **MySQL** service → choose cloud/region → wait until **Running**.
3. Open the service → **Overview → Connection information**.
4. Copy the **URI** (`mysql://avnadmin:...@host:port/defaultdb`) → `MYSQL_URI`.
5. Download the CA certificate if the provider requires TLS and pass it via `config` (`ssl`).

### Option D — PlanetScale / other managed MySQL

1. Create a database in the provider dashboard.
2. Create a password / connection string for the branch.
3. Copy the `mysql://...` connection string into `MYSQL_URI`.

---

## TLS / custom pool

Pass `config` with `ssl` for providers that require TLS, or create your own `mysql2/promise` pool:

```js
import mysql from "mysql2/promise";

const pool = await mysql.createPool({
  connectionString: process.env.MYSQL_URI,
  ssl: { rejectUnauthorized: true },
});
await useMySQLAuthState({ pool, session: "bot-1" });
```

If you pass your own `pool`, the adapter **never closes it** (`close()` is a no-op for it).

## Using with your bot

```js
const { state, saveCreds } = await useMySQLAuthState({
  uri: process.env.MYSQL_URI,
  session: process.env.SESSION_ID,
});
```

## Common errors

| Error                                       | Fix                                                       |
| ------------------------------------------- | --------------------------------------------------------- |
| `needs a pool, a uri, or a config`          | `MYSQL_URI` is empty / invalid                            |
| `table name must be a plain identifier`     | Don't use `-`, spaces or `db.table` in `table`            |
| `PROTOCOL_CONNECTION_LOST` / SSL errors     | Provider needs TLS — add `ssl` via `config` or your pool  |
| `Connection limit reached`                  | Reuse one pool instead of creating a pool per call         |
