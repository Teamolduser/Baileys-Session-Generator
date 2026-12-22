import { mkdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import pg from "pg";
import NekoDB from "@nekodb/client";
import { MongoClient } from "mongodb";
import { redisStore } from "cache-manager-ioredis-yet";
import {
  makeAuthStateFromStore,
  makeCacheManagerAuthState,
  makeDataConnectAuthStore,
  makeS3AuthStore,
  makeS3DbAuthStore,
  migrateAuthState,
  useCacheManagerAuthState,
  useD1AuthState,
  useDynamoDBAuthState,
  useFirebaseAuthState,
  useFirebaseDataConnectAuthState,
  useFirestoreAuthState,
  useMongoAuthState,
  useMongoAuthState2,
  useMongoFileAuthState,
  useMultiFileAuthState,
  useMySQLAuthState,
  useNedbAuthState,
  useNekoDBAuth,
  usePostgresAuthState,
  useR2AuthState,
  useR2DbAuthState,
  useRedisAuthState,
  useRedisAuthState2,
  useS3AuthState,
  useS3DbAuthState,
  useSingleFileAuthState,
  useSingleFileAuthStateLegacy,
  useSqliteAuthState,
  useSqliteAuthState2,
  useSqliteAuthStateBaileys,
} from "@teamolduser/khichdi";

// All auth-state helpers from @teamolduser/khichdi are imported and
// re-exported for users, but none of them are called automatically.
// The active adapter is chosen by the user via AUTH_ADAPTER,
// AUTH_ADAPTER_MODULE (custom factories), or by importing these helpers.
export {
  makeAuthStateFromStore,
  makeCacheManagerAuthState,
  makeDataConnectAuthStore,
  makeS3AuthStore,
  makeS3DbAuthStore,
  migrateAuthState,
  useCacheManagerAuthState,
  useD1AuthState,
  useDynamoDBAuthState,
  useFirebaseAuthState,
  useFirebaseDataConnectAuthState,
  useFirestoreAuthState,
  useMongoAuthState,
  useMongoAuthState2,
  useMongoFileAuthState,
  useMultiFileAuthState,
  useMySQLAuthState,
  useNedbAuthState,
  useNekoDBAuth,
  usePostgresAuthState,
  useR2AuthState,
  useR2DbAuthState,
  useRedisAuthState,
  useRedisAuthState2,
  useS3AuthState,
  useS3DbAuthState,
  useSingleFileAuthState,
  useSingleFileAuthStateLegacy,
  useSqliteAuthState,
  useSqliteAuthState2,
  useSqliteAuthStateBaileys,
};

// Turso ko root se eager import nahi karte — @tursodatabase/database ka native
// binding Android/Termux (android-arm64) ke liye exist hi nahi karta, aur khichdi
// root load hote hi turso adapter bhi load ho jata tha, jisse har platform pe
// boot crash ho jata tha. Ab sirf turso adapter chune jaane par load hota hai.
export async function useTursoAuthState(options) {
  const { useTursoAuthState: tursoAuthState } = await import(
    "@teamolduser/khichdi/lib/Extras/use-turso-auth-state.js"
  );
  return tursoAuthState(options);
}

const ALIASES = {
  auto: "auto",
  postgres: "postgres",
  postgresql: "postgres",
  pg: "postgres",
  singlefile: "singlefile",
  "single-file": "singlefile",
  single_file: "singlefile",
  single: "singlefile",
  file: "singlefile",
  multifile: "multifile",
  "multi-file": "multifile",
  multi: "multifile",
  folder: "multifile",
  sqlite: "sqlite",
  sqlite3: "sqlite",
  "sqlite-baileys": "sqlite-baileys",
  sqlite_baileys: "sqlite-baileys",
  baileys: "sqlite-baileys",
  "sqlite-v1": "sqlite-v1",
  "sqlite-legacy": "sqlite-v1",
  sqlite1: "sqlite-v1",
  "singlefile-legacy": "singlefile-legacy",
  "legacy-singlefile": "singlefile-legacy",
  singlefilelegacy: "singlefile-legacy",
  mysql: "mysql",
  mariadb: "mysql",
  mongo: "mongo",
  mongodb: "mongo",
  "mongo-file": "mongo-file",
  mongofile: "mongo-file",
  mongo_file: "mongo-file",
  "mongo-v1": "mongo-v1",
  mongo1: "mongo-v1",
  mongoauto: "mongo-v1",
  redis: "redis",
  "redis-v2": "redis-v2",
  redis2: "redis-v2",
  turso: "turso",
  libsql: "turso",
  nedb: "nedb",
  nekodb: "nekodb",
  neko: "nekodb",
  "neko-db": "nekodb",
  d1: "d1",
  "cloudflare-d1": "d1",
  dynamodb: "dynamodb",
  dynamo: "dynamodb",
  s3: "s3",
  "s3-db": "s3-db",
  s3db: "s3-db",
  r2: "r2",
  "r2-db": "r2-db",
  r2db: "r2-db",
  "firebase-rtdb": "firebase-rtdb",
  firebase: "firebase-rtdb",
  rtdb: "firebase-rtdb",
  firestore: "firestore",
  "firebase-firestore": "firestore",
  "firebase-dataconnect": "firebase-dataconnect",
  dataconnect: "firebase-dataconnect",
  "cache-manager": "cache-manager",
  cachemanager: "cache-manager",
  cache: "cache-manager",
  custom: "custom",
};

function env(name) {
  return String(process.env[name] || "").trim();
}

function requiredEnv(name, adapter, hint = "") {
  const value = env(name);
  if (!value) {
    throw new Error(
      `AUTH_ADAPTER=${adapter} needs ${name}${hint ? ` (${hint})` : ""}`,
    );
  }
  return value;
}

function ensureParent(filePath) {
  mkdirSync(dirname(resolve(filePath)), { recursive: true });
}

function resolveAdapterName() {
  const raw = (env("AUTH_ADAPTER") || "auto").toLowerCase();
  if (raw === "auto") return env("DATABASE_URL") ? "postgres" : "singlefile";

  const name = ALIASES[raw];
  if (!name) {
    throw new Error(
      `Unknown AUTH_ADAPTER "${raw}". Use one of: auto, postgres, singlefile, multifile, sqlite, sqlite-baileys, sqlite-v1, singlefile-legacy, mysql, mongo, mongo-file, mongo-v1, redis, redis-v2, turso, nedb, nekodb, d1, dynamodb, s3, s3-db, r2, r2-db, firebase-rtdb, firestore, firebase-dataconnect, cache-manager, custom`,
    );
  }
  return name;
}

export const AUTH_ADAPTER = resolveAdapterName();

export function assertAuthConfig() {
  switch (AUTH_ADAPTER) {
    case "postgres":
      requiredEnv("DATABASE_URL", "postgres", "set it or use AUTH_ADAPTER=singlefile");
      break;
    case "mysql":
      requiredEnv("MYSQL_URI", "mysql", "mysql://user:pass@host:3306/db");
      break;
    case "mongo":
    case "mongo-file":
    case "mongo-v1":
      requiredEnv("MONGODB_URI", "mongo", "mongodb:// or mongodb+srv:// URI");
      break;
    case "redis":
    case "redis-v2":
      requiredEnv("REDIS_URL", "redis", "redis:// or rediss:// URL");
      break;
    case "turso":
      if (!env("TURSO_URL") && !env("TURSO_PATH")) {
        throw new Error(
          "AUTH_ADAPTER=turso needs TURSO_URL (+ TURSO_AUTH_TOKEN) or TURSO_PATH",
        );
      }
      break;
    case "custom":
      requiredEnv("AUTH_ADAPTER_MODULE", "custom", "path to an ESM module");
      break;
    case "nekodb":
      if (!env("NEKODB_HOST") && !env("NEKODB_URL")) {
        throw new Error(
          "AUTH_ADAPTER=nekodb needs NEKODB_HOST (+ NEKODB_USERNAME/NEKODB_PASSWORD) or NEKODB_URL",
        );
      }
      break;
    case "d1":
      if (!env("D1_URL")) {
        requiredEnv("CLOUDFLARE_ACCOUNT_ID", "d1");
        requiredEnv("CLOUDFLARE_API_TOKEN", "d1");
        requiredEnv("D1_DATABASE_ID", "d1");
      }
      break;
    case "dynamodb":
      requiredEnv("DYNAMODB_TABLE", "dynamodb", "DynamoDB table name (pk/sk string keys)");
      break;
    case "s3":
    case "s3-db":
      requiredEnv("S3_BUCKET", "s3", "S3 bucket name");
      break;
    case "r2":
    case "r2-db":
      requiredEnv("R2_BUCKET", "r2", "R2 bucket name");
      if (!env("R2_ACCOUNT_ID") && !env("R2_ENDPOINT")) {
        throw new Error("AUTH_ADAPTER=r2 needs R2_ACCOUNT_ID or R2_ENDPOINT");
      }
      break;
    case "firebase-rtdb":
      requiredEnv(
        "FIREBASE_DATABASE_URL",
        "firebase-rtdb",
        "https://<project>-default-rtdb.<region>.firebasedatabase.app",
      );
      break;
    case "firestore":
      requiredEnv("FIREBASE_PROJECT_ID", "firestore", "Firebase project ID");
      break;
    case "firebase-dataconnect":
      requiredEnv("FIREBASE_DATACONNECT_ENDPOINT", "firebase-dataconnect");
      if (!env("FIREBASE_DATACONNECT_ACCESS_TOKEN") && !env("FIREBASE_DATACONNECT_TOKEN")) {
        throw new Error(
          "AUTH_ADAPTER=firebase-dataconnect needs FIREBASE_DATACONNECT_ACCESS_TOKEN",
        );
      }
      break;
    case "cache-manager":
      if (!env("CACHE_MANAGER_URL") && !env("REDIS_URL")) {
        throw new Error(
          "AUTH_ADAPTER=cache-manager needs CACHE_MANAGER_URL or REDIS_URL (redis:// or rediss://)",
        );
      }
      break;
  }
}

export function authStorageLabel() {
  switch (AUTH_ADAPTER) {
    case "singlefile":
      return `singlefile (${env("AUTH_FILE") || "auth_info/auth.json"})`;
    case "singlefile-legacy":
      return `singlefile-legacy (${env("AUTH_FILE") || "auth_info/auth.json"})`;
    case "multifile":
      return `multifile (${env("AUTH_DIR") || "auth_info/auth"})`;
    case "sqlite":
    case "sqlite-baileys":
    case "sqlite-v1":
      return `${AUTH_ADAPTER} (${env("SQLITE_PATH") || env("AUTH_DB_PATH") || "auth_info/auth.db"})`;
    case "nedb":
      return `nedb (${env("NEDB_PATH") || "auth_info/auth.nedb"})`;
    case "turso":
      return env("TURSO_URL") ? "turso (TURSO_URL)" : `turso (${env("TURSO_PATH")})`;
    default:
      return AUTH_ADAPTER;
  }
}

// For local file adapters the session lives in a file on disk. The auth
// server sends that file to the user's own chat instead of a Session ID.
export function localAuthFile(auth, sessionId) {
  const adapter = auth?.adapter;
  if (adapter === "singlefile" || adapter === "singlefile-legacy") {
    const path = env("AUTH_FILE") || "auth_info/auth.json";
    return { adapter, path, fileName: basename(path) };
  }
  if (adapter === "multifile") {
    const folder = env("AUTH_DIR") || "auth_info";
    const session = String(sessionId || "")
      .replace(/[\\/]/g, "-")
      .replace(/\.\./g, "-");
    return {
      adapter,
      path: session
        ? join(folder, session, "creds.json")
        : join(folder, "creds.json"),
      fileName: "creds.json",
    };
  }
  return null;
}

// Pools keyed by connection URL; usePostgresAuthState never closes a supplied
// pool, so keep a small cache instead of creating a new pool per request.
const pgPools = new Map();
const MAX_PG_POOLS = 10;

const URL_SCHEMES = {
  postgres: /^postgres(ql)?:\/\//i,
  mysql: /^(mysql|mariadb):\/\//i,
  mongo: /^mongodb(\+srv)?:\/\//i,
  "mongo-file": /^mongodb(\+srv)?:\/\//i,
  "mongo-v1": /^mongodb(\+srv)?:\/\//i,
  redis: /^rediss?:\/\//i,
  "redis-v2": /^rediss?:\/\//i,
  "cache-manager": /^rediss?:\/\//i,
  turso: /^(libsql|https?):\/\//i,
  nekodb: /^nekodb:\/\//i,
  d1: /^d1:\/\//i,
  dynamodb: /^dynamodb:\/\//i,
  s3: /^s3:\/\//i,
  "s3-db": /^s3:\/\//i,
  r2: /^r2:\/\//i,
  "r2-db": /^r2:\/\//i,
  "firebase-rtdb": /^https?:\/\//i,
  firestore: /^(firestore|firebase):\/\//i,
  "firebase-dataconnect": /^https?:\/\//i,
};

const URL_SCHEME_HINTS = {
  postgres: "postgres:// or postgresql://",
  mysql: "mysql:// or mariadb://",
  mongo: "mongodb:// or mongodb+srv://",
  "mongo-file": "mongodb:// or mongodb+srv://",
  "mongo-v1": "mongodb:// or mongodb+srv://",
  redis: "redis:// or rediss://",
  "redis-v2": "redis:// or rediss://",
  "cache-manager": "redis:// or rediss://",
  turso: "libsql:// or https://",
  nekodb: "nekodb://username:password@host",
  d1: "d1://<accountId>:<apiToken>@<databaseId>",
  dynamodb: "dynamodb://<accessKeyId>:<secretAccessKey>@<region>/<table>",
  s3: "s3://<accessKeyId>:<secretAccessKey>@<bucket>?region=<region>",
  "s3-db": "s3://<accessKeyId>:<secretAccessKey>@<bucket>?region=<region>",
  r2: "r2://<accountId>:<accessKeyId>:<secretAccessKey>@<bucket>",
  "r2-db": "r2://<accountId>:<accessKeyId>:<secretAccessKey>@<bucket>",
  "firebase-rtdb": "https://<project>-default-rtdb.<region>.firebasedatabase.app",
  firestore: "firestore://<projectId>",
  "firebase-dataconnect": "https://firebasedataconnect.googleapis.com/v1/...",
};

function normalizeDatabaseUrl(raw, adapter = "") {
  const url = String(raw || "").trim();
  if (!url) return "";
  const pattern = URL_SCHEMES[adapter];
  if (pattern && !pattern.test(url)) {
    const expected =
      URL_SCHEME_HINTS[adapter] || "postgres:// or postgresql://";
    throw Object.assign(
      new Error(`databaseUrl must start with ${expected}`),
      { status: 400 },
    );
  }
  return url;
}

// Auth systems selectable per request from the UI (khichdi adapters only —
// Custom Module is available only via the server env AUTH_ADAPTER=custom).
const OVERRIDE_ADAPTERS = new Set([
  "postgres",
  "singlefile",
  "singlefile-legacy",
  "multifile",
  "sqlite",
  "sqlite-baileys",
  "sqlite-v1",
  "mysql",
  "mongo",
  "mongo-file",
  "mongo-v1",
  "redis",
  "redis-v2",
  "turso",
  "nedb",
  "nekodb",
  "d1",
  "dynamodb",
  "s3",
  "s3-db",
  "r2",
  "r2-db",
  "firebase-rtdb",
  "firestore",
  "firebase-dataconnect",
  "cache-manager",
]);

function normalizeAdapterName(raw) {
  const value = String(raw || "").trim().toLowerCase();
  if (!value || value === "auto" || value === "default") return "";
  const name = ALIASES[value];
  if (!name || !OVERRIDE_ADAPTERS.has(name)) {
    throw Object.assign(
      new Error(
        `Unknown auth system "${raw}". Use one of: default, postgres, mysql, mongo, mongo-file, mongo-v1, redis, redis-v2, turso, nekodb, d1, dynamodb, s3, s3-db, r2, r2-db, firebase-rtdb, firestore, firebase-dataconnect, cache-manager, sqlite, sqlite-baileys, sqlite-v1, singlefile, singlefile-legacy, multifile, nedb`,
      ),
      { status: 400 },
    );
  }
  return name;
}

function getPgPool(url) {
  const key = url || requiredEnv("DATABASE_URL", "postgres");
  let pool = pgPools.get(key);
  if (!pool) {
    if (pgPools.size >= MAX_PG_POOLS) {
      const [oldestKey, oldestPool] = pgPools.entries().next().value;
      pgPools.delete(oldestKey);
      oldestPool.end().catch(() => {});
    }
    pool = new pg.Pool({
      connectionString: key,
      max: 5,
      idleTimeoutMillis: 30_000,
    });
    pgPools.set(key, pool);
  }
  return pool;
}

// Connected NekoDB clients keyed by URL (or "env"). useNekoDBAuth has no
// close(), so keep one shared client per URL in a small cache.
const nekoClients = new Map();
const MAX_NEKO_CLIENTS = 10;

function parseNekoDbUrl(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw Object.assign(new Error("Invalid NekoDB Database URL"), {
      status: 400,
    });
  }
  if (!url.host) {
    throw Object.assign(
      new Error("NekoDB Database URL must look like nekodb://username:password@host"),
      { status: 400 },
    );
  }
  return {
    host: url.host,
    username: decodeURIComponent(url.username || ""),
    password: decodeURIComponent(url.password || ""),
  };
}

function getNekoDB(url) {
  const key = url || "env";
  let client = nekoClients.get(key);
  if (!client) {
    if (nekoClients.size >= MAX_NEKO_CLIENTS) {
      const [oldestKey, oldestClient] = nekoClients.entries().next().value;
      nekoClients.delete(oldestKey);
      oldestClient.close?.();
    }
    client = url ? new NekoDB(parseNekoDbUrl(url)) : NekoDB.fromEnv();
    nekoClients.set(key, client);
  }
  return client;
}

// Shared Mongo clients for adapters that take a collection handle
// (mongo-file), keyed by URI.
const mongoClients = new Map();
const MAX_MONGO_CLIENTS = 10;

function getMongoClient(url) {
  let client = mongoClients.get(url);
  if (!client) {
    if (mongoClients.size >= MAX_MONGO_CLIENTS) {
      const [oldestKey, oldestClient] = mongoClients.entries().next().value;
      mongoClients.delete(oldestKey);
      oldestClient.close().catch(() => {});
    }
    client = new MongoClient(url);
    mongoClients.set(url, client);
  }
  return client;
}

function invalidUrl(label, format) {
  return Object.assign(
    new Error(`${label} Database URL must look like ${format}`),
    { status: 400 },
  );
}

function parseAuthUrl(raw, label, format) {
  try {
    return new URL(raw);
  } catch {
    throw invalidUrl(label, format);
  }
}

function decodePart(value) {
  try {
    return decodeURIComponent(value || "");
  } catch {
    return value || "";
  }
}

function queryValue(url, name) {
  if (!url) return "";
  return String(url.searchParams.get(name) || "").trim();
}

function flagValue(url, name, envName) {
  const raw = queryValue(url, name) || env(envName);
  return /^(1|true|yes|on)$/i.test(raw) ? true : undefined;
}

function numberOption(url, name, envName) {
  const raw = queryValue(url, name) || env(envName);
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function parseMongoUrlParts(raw, label) {
  const u = parseAuthUrl(
    raw,
    label,
    "mongodb://user:pass@host:27017/db or mongodb+srv://...",
  );
  const dbName =
    queryValue(u, "db") ||
    queryValue(u, "dbName") ||
    decodePart(u.pathname.replace(/^\/+/, "").split("/")[0]) ||
    env("MONGODB_DB") ||
    "";
  const collectionName =
    queryValue(u, "collection") ||
    queryValue(u, "collectionName") ||
    env("MONGODB_COLLECTION") ||
    "baileys_auth";
  return { dbName, collectionName };
}

function parseD1Url(raw) {
  const format = "d1://<accountId>:<apiToken>@<databaseId>";
  const u = parseAuthUrl(raw, "D1", format);
  const pathId = decodePart(
    u.pathname.replace(/^\/+/, "").replace(/\/+$/, ""),
  );
  const accountId =
    decodePart(u.username) ||
    (pathId ? decodePart(u.hostname) : "") ||
    queryValue(u, "accountId") ||
    env("CLOUDFLARE_ACCOUNT_ID");
  const databaseId = pathId
    ? pathId
    : decodePart(u.hostname) || queryValue(u, "databaseId");
  const apiToken =
    decodePart(u.password) ||
    queryValue(u, "apiToken") ||
    env("CLOUDFLARE_API_TOKEN");
  if (!accountId || !apiToken || !databaseId) {
    throw invalidUrl("D1", format);
  }
  return {
    accountId,
    databaseId,
    apiToken,
    table: queryValue(u, "table") || env("D1_TABLE") || undefined,
    endpoint: queryValue(u, "endpoint") || env("D1_ENDPOINT") || undefined,
  };
}

function parseDynamoDbUrl(raw) {
  const format =
    "dynamodb://<accessKeyId>:<secretAccessKey>@<region>/<table>";
  const u = parseAuthUrl(raw, "DynamoDB", format);
  const tablePath = decodePart(
    u.pathname.replace(/^\/+/, "").replace(/\/+$/, ""),
  );
  const table =
    tablePath || queryValue(u, "table") || env("DYNAMODB_TABLE");
  const region =
    (tablePath ? decodePart(u.hostname) : "") ||
    queryValue(u, "region") ||
    env("AWS_REGION") ||
    "us-east-1";
  const accessKeyId =
    decodePart(u.username) ||
    queryValue(u, "accessKeyId") ||
    env("AWS_ACCESS_KEY_ID");
  const secretAccessKey =
    decodePart(u.password) ||
    queryValue(u, "secretAccessKey") ||
    env("AWS_SECRET_ACCESS_KEY");
  const sessionToken =
    queryValue(u, "sessionToken") || env("AWS_SESSION_TOKEN");
  if (!table) throw invalidUrl("DynamoDB", format);
  if (Boolean(accessKeyId) !== Boolean(secretAccessKey)) {
    throw Object.assign(
      new Error(
        "DynamoDB Database URL needs both accessKeyId and secretAccessKey (or neither to use AWS env)",
      ),
      { status: 400 },
    );
  }
  return {
    table,
    region,
    prefix: queryValue(u, "prefix") || env("DYNAMODB_PREFIX") || undefined,
    endpoint:
      queryValue(u, "endpoint") || env("DYNAMODB_ENDPOINT") || undefined,
    credentials:
      accessKeyId && secretAccessKey
        ? {
            accessKeyId,
            secretAccessKey,
            ...(sessionToken ? { sessionToken } : {}),
          }
        : undefined,
  };
}

function parseS3Url(raw) {
  const format =
    "s3://<accessKeyId>:<secretAccessKey>@<bucket>?region=<region>";
  const u = parseAuthUrl(raw, "S3", format);
  const bucket =
    decodePart(u.hostname) || queryValue(u, "bucket") || env("S3_BUCKET");
  if (!bucket) throw invalidUrl("S3", format);
  const accessKeyId =
    decodePart(u.username) ||
    queryValue(u, "accessKeyId") ||
    env("S3_ACCESS_KEY_ID") ||
    env("AWS_ACCESS_KEY_ID");
  const secretAccessKey =
    decodePart(u.password) ||
    queryValue(u, "secretAccessKey") ||
    env("S3_SECRET_ACCESS_KEY") ||
    env("AWS_SECRET_ACCESS_KEY");
  const sessionToken =
    queryValue(u, "sessionToken") || env("AWS_SESSION_TOKEN");
  if (Boolean(accessKeyId) !== Boolean(secretAccessKey)) {
    throw Object.assign(
      new Error(
        "S3 Database URL needs both accessKeyId and secretAccessKey (or neither to use AWS env)",
      ),
      { status: 400 },
    );
  }
  return {
    bucket,
    region: queryValue(u, "region") || env("AWS_REGION") || "us-east-1",
    endpoint:
      queryValue(u, "endpoint") ||
      env("S3_ENDPOINT") ||
      env("AWS_ENDPOINT_URL_S3") ||
      env("AWS_ENDPOINT_URL") ||
      undefined,
    forcePathStyle: flagValue(u, "forcePathStyle", "S3_FORCE_PATH_STYLE"),
    prefix: queryValue(u, "prefix") || env("S3_PREFIX") || undefined,
    flushIntervalMs: numberOption(
      u,
      "flushIntervalMs",
      "S3_FLUSH_INTERVAL_MS",
    ),
    credentials:
      accessKeyId && secretAccessKey
        ? {
            accessKeyId,
            secretAccessKey,
            ...(sessionToken ? { sessionToken } : {}),
          }
        : undefined,
  };
}

function parseR2Url(raw) {
  const format =
    "r2://<accountId>:<accessKeyId>:<secretAccessKey>@<bucket>";
  const u = parseAuthUrl(raw, "R2", format);
  const bucket =
    decodePart(u.hostname) || queryValue(u, "bucket") || env("R2_BUCKET");
  const accountId =
    decodePart(u.username) ||
    queryValue(u, "accountId") ||
    env("R2_ACCOUNT_ID");
  let accessKeyId =
    queryValue(u, "accessKeyId") ||
    env("R2_ACCESS_KEY_ID") ||
    env("AWS_ACCESS_KEY_ID");
  let secretAccessKey =
    queryValue(u, "secretAccessKey") ||
    env("R2_SECRET_ACCESS_KEY") ||
    env("AWS_SECRET_ACCESS_KEY");
  const rawPassword = decodePart(u.password);
  if (rawPassword) {
    const sep = rawPassword.indexOf(":");
    if (sep === -1) throw invalidUrl("R2", format);
    accessKeyId = rawPassword.slice(0, sep);
    secretAccessKey = rawPassword.slice(sep + 1);
  }
  if (!bucket) throw invalidUrl("R2", format);
  const endpoint = queryValue(u, "endpoint") || env("R2_ENDPOINT") || undefined;
  if (!accountId && !endpoint) throw invalidUrl("R2", format);
  if (Boolean(accessKeyId) !== Boolean(secretAccessKey)) {
    throw Object.assign(
      new Error(
        "R2 Database URL needs both accessKeyId and secretAccessKey (or neither to use AWS env)",
      ),
      { status: 400 },
    );
  }
  return {
    bucket,
    accountId: accountId || undefined,
    endpoint,
    forcePathStyle: flagValue(u, "forcePathStyle", "R2_FORCE_PATH_STYLE"),
    prefix: queryValue(u, "prefix") || env("R2_PREFIX") || undefined,
    flushIntervalMs: numberOption(
      u,
      "flushIntervalMs",
      "R2_FLUSH_INTERVAL_MS",
    ),
    accessKeyId,
    secretAccessKey,
    sessionToken:
      queryValue(u, "sessionToken") || env("AWS_SESSION_TOKEN") || undefined,
  };
}

function parseFirebaseRtdbUrl(raw) {
  const format =
    "https://<project>-default-rtdb.<region>.firebasedatabase.app";
  const u = parseAuthUrl(raw, "Firebase Realtime Database", format);
  if (!/^https?:$/i.test(u.protocol) || !u.hostname) {
    throw invalidUrl("Firebase Realtime Database", format);
  }
  const serviceAccount =
    queryValue(u, "serviceAccount") ||
    env("FIREBASE_SERVICE_ACCOUNT") ||
    undefined;
  return {
    databaseURL: `${u.protocol}//${u.host}${u.pathname}`,
    serviceAccount,
    projectId:
      queryValue(u, "projectId") || env("FIREBASE_PROJECT_ID") || undefined,
    prefix: env("FIREBASE_PREFIX") || undefined,
  };
}

function parseFirestoreUrl(raw) {
  const format = "firestore://<projectId>";
  const u = parseAuthUrl(raw, "Firestore", format);
  if (!/^(firestore|firebase):$/i.test(u.protocol)) {
    throw invalidUrl("Firestore", format);
  }
  const projectId =
    decodePart(
      u.pathname.replace(/^\/+/, "").replace(/\/+$/, ""),
    ) ||
    decodePart(u.hostname) ||
    queryValue(u, "projectId") ||
    "";
  if (!projectId) throw invalidUrl("Firestore", format);
  return {
    projectId,
    databaseId:
      queryValue(u, "databaseId") ||
      env("FIRESTORE_DATABASE_ID") ||
      env("FIREBASE_FIRESTORE_DATABASE_ID") ||
      undefined,
    serviceAccount:
      queryValue(u, "serviceAccount") ||
      env("FIREBASE_SERVICE_ACCOUNT") ||
      undefined,
    prefix: env("FIREBASE_PREFIX") || undefined,
  };
}

function parseDataConnectUrl(raw) {
  const format = "https://firebasedataconnect.googleapis.com/v1/...";
  const u = parseAuthUrl(raw, "Firebase Data Connect", format);
  if (!/^https?:$/i.test(u.protocol) || !u.hostname) {
    throw invalidUrl("Firebase Data Connect", format);
  }
  const accessToken =
    queryValue(u, "accessToken") ||
    env("FIREBASE_DATACONNECT_ACCESS_TOKEN") ||
    env("FIREBASE_DATACONNECT_TOKEN") ||
    env("GOOGLE_OAUTH_ACCESS_TOKEN") ||
    "";
  if (!accessToken) {
    throw Object.assign(
      new Error(
        "Firebase Data Connect Database URL needs an access token — add ?accessToken=... or set FIREBASE_DATACONNECT_ACCESS_TOKEN",
      ),
      { status: 400 },
    );
  }
  return {
    endpoint: `${u.protocol}//${u.host}${u.pathname}`,
    accessToken,
    table: queryValue(u, "table") || env("FIREBASE_DATACONNECT_TABLE") || undefined,
    sessionColumn:
      queryValue(u, "sessionColumn") ||
      env("FIREBASE_DATACONNECT_SESSION_COLUMN") ||
      undefined,
  };
}

// Custom adapter module: `export default (sessionId) => ({ state, saveCreds, ... })`
let customFactoryPromise = null;
async function getCustomFactory() {
  if (!customFactoryPromise) {
    const modulePath = requiredEnv("AUTH_ADAPTER_MODULE", "custom");
    const resolved = resolve(process.cwd(), modulePath);
    customFactoryPromise = import(pathToFileURL(resolved).href).then((mod) => {
      const factory = mod.default || mod.createAuthState;
      if (typeof factory !== "function") {
        throw new Error(
          `AUTH_ADAPTER_MODULE (${modulePath}) must export default function(sessionId)`,
        );
      }
      return factory;
    });
  }
  return customFactoryPromise;
}

function normalizeAuth(name, raw) {
  const rawSaveCreds = raw?.saveCreds || raw?.saveState;
  if (!raw || !raw.state || typeof rawSaveCreds !== "function") {
    throw new Error(
      `Auth adapter "${name}" must return { state, saveCreds, ... }`,
    );
  }

  const flush = typeof raw.flush === "function" ? raw.flush.bind(raw) : null;
  const rawClose = typeof raw.close === "function" ? raw.close.bind(raw) : null;
  const rawClearAuth =
    typeof raw.clearAuth === "function"
      ? raw.clearAuth.bind(raw)
      : typeof raw.clearState === "function"
        ? raw.clearState.bind(raw)
        : null;
  let closed = false;

  return {
    adapter: name,
    state: raw.state,
    saveCreds: rawSaveCreds.bind(raw),
    clearAuth: rawClearAuth || (async () => {}),
    flush: flush ? async () => await flush() : null,
    close: async () => {
      if (closed) return;
      closed = true;
      if (rawClose) await rawClose();
    },
  };
}

async function createCustomAuthState(sessionId) {
  const factory = await getCustomFactory();
  return normalizeAuth("custom", await factory(sessionId));
}

async function createPostgresAuthState(sessionId, url) {
  return normalizeAuth(
    "postgres",
    await usePostgresAuthState({
      pool: getPgPool(url),
      table: env("POSTGRES_TABLE") || undefined,
      session: sessionId,
    }),
  );
}

function requireDatabaseUrl(value, label) {
  if (!value) {
    throw Object.assign(
      new Error(`${label} auth system needs a Database URL`),
      { status: 400 },
    );
  }
  return value;
}

function dbUrlFor(override, databaseUrl, envValue, label) {
  if (override) return requireDatabaseUrl(databaseUrl, label);
  return requireDatabaseUrl(databaseUrl || envValue, label);
}

function envCredentials(keyVar, secretVar, tokenVar) {
  const accessKeyId = env(keyVar) || env("AWS_ACCESS_KEY_ID");
  const secretAccessKey = env(secretVar) || env("AWS_SECRET_ACCESS_KEY");
  if (!accessKeyId && !secretAccessKey) return undefined;
  if (!accessKeyId || !secretAccessKey) {
    throw Object.assign(
      new Error(`Both ${keyVar} and ${secretVar} are required`),
      { status: 400 },
    );
  }
  const sessionToken = tokenVar ? env(tokenVar) : env("AWS_SESSION_TOKEN");
  return {
    accessKeyId,
    secretAccessKey,
    ...(sessionToken ? { sessionToken } : {}),
  };
}

export async function createAuthState(sessionId, options = {}) {
  // Per-request overrides from the UI. Empty/missing -> env-based default.
  const rawDatabaseUrl = String(options?.databaseUrl || "").trim();
  const adapterOverride = normalizeAdapterName(options?.adapter);
  const override = Boolean(adapterOverride);

  // Backward compat: a databaseUrl with no explicit auth system means Postgres.
  const effectiveAdapter =
    adapterOverride || (rawDatabaseUrl ? "postgres" : "");
  const databaseUrl = normalizeDatabaseUrl(
    rawDatabaseUrl,
    effectiveAdapter,
  );

  if (!adapterOverride && databaseUrl) {
    return createPostgresAuthState(sessionId, databaseUrl);
  }

  const adapter = adapterOverride || AUTH_ADAPTER;

  switch (adapter) {
    case "postgres":
      return createPostgresAuthState(
        sessionId,
        dbUrlFor(override, databaseUrl, env("DATABASE_URL"), "Postgres"),
      );

    case "singlefile": {
      const filename = env("AUTH_FILE") || "auth_info/auth.json";
      ensureParent(filename);
      return normalizeAuth(
        "singlefile",
        await useSingleFileAuthState({ filename, session: sessionId }),
      );
    }

    case "singlefile-legacy": {
      const filename = env("AUTH_FILE") || "auth_info/auth.json";
      ensureParent(filename);
      return normalizeAuth(
        "singlefile-legacy",
        await useSingleFileAuthStateLegacy({ filename }),
      );
    }

    case "multifile": {
      const foldername = env("AUTH_DIR") || "auth_info";
      mkdirSync(foldername, { recursive: true });
      return normalizeAuth(
        "multifile",
        await useMultiFileAuthState({ foldername, session: sessionId }),
      );
    }

    case "sqlite": {
      const dbPath =
        env("SQLITE_PATH") || env("AUTH_DB_PATH") || "auth_info/auth.db";
      ensureParent(dbPath);
      return normalizeAuth(
        "sqlite",
        await useSqliteAuthState2({ dbPath, session: sessionId }),
      );
    }

    case "sqlite-v1": {
      const dbPath =
        env("SQLITE_PATH") || env("AUTH_DB_PATH") || "auth_info/auth.db";
      ensureParent(dbPath);
      return normalizeAuth(
        "sqlite-v1",
        await useSqliteAuthState({ dbPath }),
      );
    }

    case "sqlite-baileys": {
      const dbPath =
        env("SQLITE_PATH") || env("AUTH_DB_PATH") || "auth_info/auth.db";
      ensureParent(dbPath);
      return normalizeAuth(
        "sqlite-baileys",
        await useSqliteAuthStateBaileys({ dbPath, session: sessionId }),
      );
    }

    case "mysql":
      return normalizeAuth(
        "mysql",
        await useMySQLAuthState({
          uri: dbUrlFor(override, databaseUrl, env("MYSQL_URI"), "MySQL"),
          table: env("MYSQL_TABLE") || "baileys_auth",
          session: sessionId,
        }),
      );

    case "mongo":
      return normalizeAuth(
        "mongo",
        await useMongoAuthState2({
          uri: dbUrlFor(
            override,
            databaseUrl,
            env("MONGODB_URI"),
            "MongoDB",
          ),
          dbName: env("MONGODB_DB") || undefined,
          collectionName: env("MONGODB_COLLECTION") || "baileys_auth",
          session: sessionId,
        }),
      );

    case "mongo-file": {
      const uri = dbUrlFor(override, databaseUrl, env("MONGODB_URI"), "MongoDB");
      const { dbName, collectionName } = parseMongoUrlParts(uri, "MongoDB");
      const collection = getMongoClient(uri)
        .db(dbName || undefined)
        .collection(collectionName);
      return normalizeAuth(
        "mongo-file",
        await useMongoFileAuthState({ collection, session: sessionId }),
      );
    }

    case "mongo-v1": {
      const uri = dbUrlFor(override, databaseUrl, env("MONGODB_URI"), "MongoDB");
      const { dbName, collectionName } = parseMongoUrlParts(uri, "MongoDB");
      return normalizeAuth(
        "mongo-v1",
        await useMongoAuthState({
          uri,
          dbName: dbName || undefined,
          collectionName,
          session: sessionId,
        }),
      );
    }

    case "redis":
      return normalizeAuth(
        "redis",
        await useRedisAuthState({
          uri: dbUrlFor(override, databaseUrl, env("REDIS_URL"), "Redis"),
          prefix: env("REDIS_PREFIX") || "baileys_auth",
          session: sessionId,
        }),
      );

    case "redis-v2":
      return normalizeAuth(
        "redis-v2",
        await useRedisAuthState2({
          url: dbUrlFor(override, databaseUrl, env("REDIS_URL"), "Redis"),
          prefix: env("REDIS_PREFIX") || "baileys_auth",
          session: sessionId,
        }),
      );

    case "turso": {
      const url = override
        ? requireDatabaseUrl(databaseUrl, "Turso")
        : databaseUrl || env("TURSO_URL");
      const path = override ? "" : env("TURSO_PATH");
      const table = env("TURSO_TABLE") || "baileys_auth";
      if (url) {
        return normalizeAuth(
          "turso",
          await useTursoAuthState({
            url,
            authToken: env("TURSO_AUTH_TOKEN") || undefined,
            table,
            session: sessionId,
          }),
        );
      }
      if (path) {
        ensureParent(path);
        return normalizeAuth(
          "turso",
          await useTursoAuthState({ path, table, session: sessionId }),
        );
      }
      throw Object.assign(
        new Error(
          "Turso auth system needs a Database URL (libsql:// or https://) or TURSO_PATH",
        ),
        { status: 400 },
      );
    }

    case "nedb": {
      const filename = env("NEDB_PATH") || "auth_info/auth.nedb";
      ensureParent(filename);
      return normalizeAuth(
        "nedb",
        await useNedbAuthState({ filename, session: sessionId }),
      );
    }

    case "nekodb": {
      const url = override
        ? requireDatabaseUrl(databaseUrl, "NekoDB")
        : databaseUrl || env("NEKODB_URL");
      if (!url && !env("NEKODB_HOST")) {
        throw Object.assign(
          new Error(
            "NekoDB auth system needs a Database URL (nekodb://username:password@host)",
          ),
          { status: 400 },
        );
      }
      return normalizeAuth(
        "nekodb",
        await useNekoDBAuth({
          db: getNekoDB(url),
          collectionName: env("NEKODB_COLLECTION") || "baileys_auth",
          session: sessionId,
        }),
      );
    }

    case "d1": {
      const rawUrl = override
        ? requireDatabaseUrl(databaseUrl, "D1")
        : databaseUrl || env("D1_URL");
      let opts;
      if (rawUrl) {
        opts = parseD1Url(rawUrl);
      } else {
        const accountId = env("CLOUDFLARE_ACCOUNT_ID");
        const apiToken = env("CLOUDFLARE_API_TOKEN");
        const databaseId = env("D1_DATABASE_ID");
        if (!accountId || !apiToken || !databaseId) {
          throw Object.assign(
            new Error(
              "D1 auth system needs a Database URL (d1://<accountId>:<apiToken>@<databaseId>) or CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN + D1_DATABASE_ID",
            ),
            { status: 400 },
          );
        }
        opts = {
          accountId,
          databaseId,
          apiToken,
          table: env("D1_TABLE") || undefined,
          endpoint: env("D1_ENDPOINT") || undefined,
        };
      }
      return normalizeAuth(
        "d1",
        await useD1AuthState({ ...opts, session: sessionId }),
      );
    }

    case "dynamodb": {
      const rawUrl = override
        ? requireDatabaseUrl(databaseUrl, "DynamoDB")
        : databaseUrl || env("DYNAMODB_URL");
      const opts = rawUrl
        ? parseDynamoDbUrl(rawUrl)
        : {
            table: env("DYNAMODB_TABLE"),
            region: env("AWS_REGION") || "us-east-1",
            prefix: env("DYNAMODB_PREFIX") || undefined,
            endpoint: env("DYNAMODB_ENDPOINT") || undefined,
            credentials: envCredentials(
              "AWS_ACCESS_KEY_ID",
              "AWS_SECRET_ACCESS_KEY",
              "AWS_SESSION_TOKEN",
            ),
          };
      if (!opts.table) {
        throw Object.assign(
          new Error(
            "DynamoDB auth system needs a Database URL (dynamodb://<accessKeyId>:<secretAccessKey>@<region>/<table>) or DYNAMODB_TABLE",
          ),
          { status: 400 },
        );
      }
      return normalizeAuth(
        "dynamodb",
        await useDynamoDBAuthState({ ...opts, session: sessionId }),
      );
    }

    case "s3":
    case "s3-db": {
      const rawUrl = override
        ? requireDatabaseUrl(databaseUrl, "S3")
        : databaseUrl || env("S3_URL");
      let opts;
      if (rawUrl) {
        opts = parseS3Url(rawUrl);
      } else {
        const bucket = env("S3_BUCKET");
        if (!bucket) {
          throw Object.assign(
            new Error(
              "S3 auth system needs a Database URL (s3://<accessKeyId>:<secretAccessKey>@<bucket>?region=<region>) or S3_BUCKET",
            ),
            { status: 400 },
          );
        }
        opts = {
          bucket,
          region: env("AWS_REGION") || "us-east-1",
          endpoint:
            env("S3_ENDPOINT") ||
            env("AWS_ENDPOINT_URL_S3") ||
            env("AWS_ENDPOINT_URL") ||
            undefined,
          forcePathStyle: flagValue(
            null,
            "forcePathStyle",
            "S3_FORCE_PATH_STYLE",
          ),
          prefix: env("S3_PREFIX") || undefined,
          flushIntervalMs: env("S3_FLUSH_INTERVAL_MS")
            ? Number(env("S3_FLUSH_INTERVAL_MS"))
            : undefined,
          credentials: envCredentials(
            "S3_ACCESS_KEY_ID",
            "S3_SECRET_ACCESS_KEY",
            "AWS_SESSION_TOKEN",
          ),
        };
      }
      const factory = adapter === "s3-db" ? useS3DbAuthState : useS3AuthState;
      return normalizeAuth(
        adapter,
        await factory({ ...opts, session: sessionId }),
      );
    }

    case "r2":
    case "r2-db": {
      const rawUrl = override
        ? requireDatabaseUrl(databaseUrl, "R2")
        : databaseUrl || env("R2_URL");
      let opts;
      if (rawUrl) {
        opts = parseR2Url(rawUrl);
      } else {
        const bucket = env("R2_BUCKET");
        const accountId = env("R2_ACCOUNT_ID");
        const endpoint = env("R2_ENDPOINT") || undefined;
        if (!bucket || (!accountId && !endpoint)) {
          throw Object.assign(
            new Error(
              "R2 auth system needs a Database URL (r2://<accountId>:<accessKeyId>:<secretAccessKey>@<bucket>) or R2_BUCKET + R2_ACCOUNT_ID",
            ),
            { status: 400 },
          );
        }
        const credentials = envCredentials(
          "R2_ACCESS_KEY_ID",
          "R2_SECRET_ACCESS_KEY",
          "AWS_SESSION_TOKEN",
        );
        opts = {
          bucket,
          accountId: accountId || undefined,
          endpoint,
          accessKeyId: credentials?.accessKeyId,
          secretAccessKey: credentials?.secretAccessKey,
          sessionToken: credentials?.sessionToken,
          forcePathStyle: flagValue(
            null,
            "forcePathStyle",
            "R2_FORCE_PATH_STYLE",
          ),
          prefix: env("R2_PREFIX") || undefined,
          flushIntervalMs: env("R2_FLUSH_INTERVAL_MS")
            ? Number(env("R2_FLUSH_INTERVAL_MS"))
            : undefined,
        };
      }
      const factory =
        adapter === "r2-db" ? useR2DbAuthState : useR2AuthState;
      return normalizeAuth(
        adapter,
        await factory({ ...opts, session: sessionId }),
      );
    }

    case "firebase-rtdb": {
      const rawUrl = override
        ? requireDatabaseUrl(databaseUrl, "Firebase Realtime Database")
        : databaseUrl || env("FIREBASE_DATABASE_URL");
      if (!rawUrl) {
        throw Object.assign(
          new Error(
            "Firebase Realtime Database auth system needs a Database URL (https://<project>-default-rtdb.<region>.firebasedatabase.app)",
          ),
          { status: 400 },
        );
      }
      const opts = parseFirebaseRtdbUrl(rawUrl);
      return normalizeAuth(
        "firebase-rtdb",
        await useFirebaseAuthState({ ...opts, session: sessionId }),
      );
    }

    case "firestore": {
      const rawUrl = override
        ? requireDatabaseUrl(databaseUrl, "Firestore")
        : databaseUrl || env("FIRESTORE_URL");
      let opts;
      if (rawUrl) {
        opts = parseFirestoreUrl(rawUrl);
      } else {
        const projectId = env("FIREBASE_PROJECT_ID");
        if (!projectId) {
          throw Object.assign(
            new Error(
              "Firestore auth system needs a Database URL (firestore://<projectId>) or FIREBASE_PROJECT_ID",
            ),
            { status: 400 },
          );
        }
        opts = {
          projectId,
          databaseId:
            env("FIRESTORE_DATABASE_ID") ||
            env("FIREBASE_FIRESTORE_DATABASE_ID") ||
            undefined,
          serviceAccount: env("FIREBASE_SERVICE_ACCOUNT") || undefined,
          prefix: env("FIREBASE_PREFIX") || undefined,
        };
      }
      return normalizeAuth(
        "firestore",
        await useFirestoreAuthState({ ...opts, session: sessionId }),
      );
    }

    case "firebase-dataconnect": {
      const rawUrl = override
        ? requireDatabaseUrl(databaseUrl, "Firebase Data Connect")
        : databaseUrl || env("FIREBASE_DATACONNECT_ENDPOINT");
      if (!rawUrl) {
        throw Object.assign(
          new Error(
            "Firebase Data Connect auth system needs a Database URL (https://firebasedataconnect.googleapis.com/v1/...)",
          ),
          { status: 400 },
        );
      }
      const opts = parseDataConnectUrl(rawUrl);
      return normalizeAuth(
        "firebase-dataconnect",
        await useFirebaseDataConnectAuthState({
          ...opts,
          session: sessionId,
        }),
      );
    }

    case "cache-manager": {
      const url = dbUrlFor(
        override,
        databaseUrl,
        env("CACHE_MANAGER_URL") || env("REDIS_URL"),
        "cache-manager",
      );
      const store = await redisStore({ url });
      const raw = await useCacheManagerAuthState({
        store,
        session: sessionId,
      });
      raw.close = async () => {
        try {
          await store.client?.quit?.();
        } catch {}
      };
      return normalizeAuth("cache-manager", raw);
    }

    case "custom":
      return createCustomAuthState(sessionId);

    default:
      throw new Error(`Unsupported AUTH_ADAPTER "${AUTH_ADAPTER}"`);
  }
}

export async function flushAuth(auth) {
  if (auth?.flush) await auth.flush();
}

export async function closeAuth(auth) {
  if (auth?.close) await auth.close();
}
