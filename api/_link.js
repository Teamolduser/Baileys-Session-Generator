import { randomBytes } from "node:crypto";
import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestWaWebVersion,
  jidNormalizedUser,
} from "@teamolduser/khichdi";
import pino from "pino";
import {
  closeAuth,
  createAuthState,
  flushAuth,
  localAuthFile,
} from "../auth-state.js";

// Vercel serverless core — server.js ke linkWhatsApp ka copy, bina HTTP server ke.
// Note: serverless me response ke baad background kaam (Saved Messages me
// Session ID/auth file bhejna) guarantee nahi hota.

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function selfJidFrom(sock) {
  const raw = typeof sock?.user?.id === "string" ? sock.user.id.trim() : "";
  if (!raw) return null;
  try {
    return jidNormalizedUser(raw);
  } catch {
    const [userPart, server = "s.whatsapp.net"] = raw.split("@");
    const user = userPart.split(":")[0];
    return user ? `${user}@${server}` : null;
  }
}

const SESSION_PREFIX = process.env.SESSION_PREFIX || "session_";
const generateSessionId = () =>
  SESSION_PREFIX + randomBytes(16).toString("base64url");

const IDLE_TIMEOUT_MS = Number(process.env.IDLE_TIMEOUT_MS) || 1000 * 60 * 3;

const SESSION_ID_REGEX = /^[A-Za-z0-9_-]{4,64}$/;

function sanitizeSessionId(rawId) {
  if (!rawId) return undefined;
  const id = String(rawId || "").trim().replace(/^SESSION_PREFIX_/, "");
  if (SESSION_ID_REGEX.test(id)) return id;
  return undefined;
}

async function acquireSessionAuth(sessionId, authOptions = {}) {
  const auth = await createAuthState(sessionId, authOptions);
  if (auth.state?.creds?.registered) {
    await closeAuth(auth);
    throw Object.assign(
      new Error("sessionId is already in use, choose another one"),
      { status: 409 },
    );
  }
  return auth;
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function cors(res) {
  for (const [k, v] of Object.entries(CORS)) res.setHeader(k, v);
}

async function linkWhatsApp(
  mode = "qr",
  number = null,
  sessionId = null,
  existingAuth = null,
  authOptions = {},
) {
  sessionId = sessionId || generateSessionId();

  const auth = existingAuth || (await createAuthState(sessionId, authOptions));
  const { state } = auth;
  const saveCreds = async () => {
    await auth.saveCreds();
    await flushAuth(auth);
  };
  const { version } = await fetchLatestWaWebVersion();

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
    logger: pino({ level: "silent" }),
    browser: Browsers.ubuntu("Firefox"),
    version,
  });

  return new Promise((resolve) => {
    let result = { sessionId, pairingCode: null, qr: null };
    let pairingRequested = false;
    let resolved = false;

    const finish = () => {
      if (!resolved) {
        resolved = true;
        resolve(result);
      }
    };

    setTimeout(finish, 30000);

    let opened = false;
    const idle = setTimeout(() => {
      if (!opened) sock.end(undefined);
    }, IDLE_TIMEOUT_MS);

    sock.ev.on("creds.update", saveCreds);
    sock.ev.on(
      "connection.update",
      async ({ connection, qr, lastDisconnect }) => {
        if (mode === "qr" && !number) {
          pairingRequested = true;
          if (qr) {
            result.qr = qr;
            finish();
          }
        }

        if (
          mode === "pair" &&
          number &&
          !pairingRequested &&
          !state.creds.registered
        ) {
          pairingRequested = true;
          try {
            const pairingCode = await sock.requestPairingCode(number);
            result.pairingCode = pairingCode;
            finish();
          } catch (e) {
            console.error("pair error:", e.message);
            finish();
          }
        }

        if (connection === "open") {
          console.log("[wa] connected as", sock.user?.id);
          opened = true;
          clearTimeout(idle);
          try {
            await delay(5000);

            const selfJid = selfJidFrom(sock);
            if (!selfJid) {
              throw new Error("sock.user.id is missing; cannot send auth");
            }

            const authFile = localAuthFile(auth, sessionId);
            if (authFile) {
              try {
                await auth.saveCreds();
                await flushAuth(auth);
              } catch (e) {
                console.error(
                  "[wa] saveCreds/flushAuth failed (non-fatal):",
                  e.message,
                );
              }
              const { readFileSync } = await import("node:fs");
              const fileData = readFileSync(authFile.path);
              await sock.sendMessage(selfJid, {
                document: fileData,
                mimetype: "application/json",
                fileName: authFile.fileName,
                caption: `🔐 WhatsApp Auth File (${authFile.adapter})\n\n⚠️ Do not share this file with anyone.`,
              });
            } else {
              await sock.sendMessage(selfJid, {
                text: `🔐 Session ID:\n\n${sessionId}`,
              });
              await sock.sendMessage(selfJid, {
                text: "⚠️ Do not share this ID with anyone.",
              });
            }

            await delay(2000);
            await flushAuth(auth);
            sock.end(undefined);
          } catch (e) {
            console.error("session failed:", e.message);
          }
        }

        if (connection === "close") {
          clearTimeout(idle);
          const code = lastDisconnect?.error?.output?.statusCode;
          await flushAuth(auth).catch(console.error);
          await closeAuth(auth).catch(console.error);
          if (code === DisconnectReason.loggedOut) {
            console.log("[wa] logged out");
          }
        }
      },
    );
  });
}

export {
  CORS,
  acquireSessionAuth,
  cors,
  generateSessionId,
  linkWhatsApp,
  sanitizeSessionId,
};
