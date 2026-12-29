import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestWaWebVersion,
  jidNormalizedUser,
  Button,
  ButtonV2,
} from "@teamolduser/khichdi";

// WA Web version ko cache karo — 515 reconnect pe re-fetch ka wait na ho
let cachedWaVersion = null;

// Session message ka builder: "v1" (Button, native Copy) ya "v2" (ButtonV2, legacy buttons)
const SESSION_MSG_BUILDER = (
  process.env.SESSION_MSG_BUILDER || "v1"
).toLowerCase();
import pino from "pino";
import {
  assertAuthConfig,
  authStorageLabel,
  closeAuth,
  createAuthState,
  flushAuth,
  localAuthFile,
} from "./auth-state.js";

const PORT = process.env.PORT || 8000;

try {
  assertAuthConfig();
} catch (e) {
  console.error("Auth config error:", e.message);
  process.exit(1);
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

// sendMessage can hang indefinitely on a flaky link — cap every send at 30s
// so the flow always reaches the fallback / close instead of stalling forever.
const SEND_TIMEOUT_MS = 5000;
const withTimeout = (label, promise) =>
  Promise.race([
    promise,
    delay(SEND_TIMEOUT_MS).then(() => {
      throw new Error(`${label} timed out after ${SEND_TIMEOUT_MS / 1000}s`);
    }),
  ]);

// khichdi 1.4.0's Button/ButtonV2.send() attaches a WA-Business-style <biz> node
// (native_flow_name=cta_copy) that regular WhatsApp accounts ignore — the message
// delivers but the buttons never render. The 1.3.0-style v:9 "mixed" biz node is
// the shape regular accounts render, so build with the builder and relay ourselves.
const BUTTONS_BIZ_NODE = {
  tag: "biz",
  attrs: {},
  content: [
    {
      tag: "interactive",
      attrs: { type: "native_flow", v: "1" },
      content: [{ tag: "native_flow", attrs: { v: "9", name: "mixed" } }],
    },
  ],
};

const sendButtonMessage = async (label, sock, jid, builder) => {
  const msg = await withTimeout(`${label} (build)`, builder.build(jid));
  await withTimeout(
    `${label} (relay)`,
    sock.relayMessage(msg.key.remoteJid, msg.message, {
      messageId: msg.key.id,
      additionalNodes: [BUTTONS_BIZ_NODE],
    }),
  );
};

// Baileys returns sock.user.id with a device suffix (e.g. "9198...:12@s.whatsapp.net").
// Sending to that raw JID can fail, so strip the device suffix for self-messages.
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

// Session ID = key for the creds in DB, so make it unguessable
const SESSION_PREFIX = process.env.SESSION_PREFIX || "session_";
const generateSessionId = () =>
  SESSION_PREFIX + randomBytes(16).toString("base64url");

const IDLE_TIMEOUT_MS = Number(process.env.IDLE_TIMEOUT_MS) || 1000 * 60 * 3;

// Custom session ID — the caller can supply their own (it becomes the DB key)
const SESSION_ID_REGEX = /^[A-Za-z0-9_-]{4,64}$/;

function sanitizeSessionId(rawId) {
  if (!rawId) return undefined;
  const id = String(rawId || "")
    .trim()
    .replace(/^SESSION_PREFIX_/, "");
  if (SESSION_ID_REGEX.test(id)) return id;
  return undefined;
}

// Reject a custom ID that belongs to an already linked (registered) account —
// otherwise the server would connect with its creds and send a "Session ID"
// message to that account. Reuses the opened auth state for the link call.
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

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function send(res, status, body, type = "application/json") {
  res.writeHead(status, { ...CORS, "Content-Type": type });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
}

function readJson(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let failed = false;
    const chunks = [];
    req.on("data", (c) => {
      if (failed) return; // keep draining so the 413 can be sent
      size += c.length;
      if (size > limit) {
        failed = true;
        return reject(
          Object.assign(new Error("body too large"), { status: 413 }),
        );
      }
      chunks.push(c);
    });
    req.on("end", () => {
      if (failed) return;
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf-8")));
      } catch {
        reject(Object.assign(new Error("invalid json"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

// ─────────────────────────────────────────────
// Core link function
// ─────────────────────────────────────────────
async function linkWhatsApp(
  mode = "qr",
  number = null,
  sessionId = null,
  existingAuth = null,
  authOptions = {},
  msgBuilder = null,
) {
  sessionId = sessionId || generateSessionId();
  msgBuilder = ["v1", "v2"].includes(String(msgBuilder || "").toLowerCase())
    ? String(msgBuilder).toLowerCase()
    : SESSION_MSG_BUILDER;

  const auth = existingAuth || (await createAuthState(sessionId, authOptions));
  const { state } = auth;
  const saveCreds = async () => {
    await auth.saveCreds();
    await flushAuth(auth);
  };
  if (!cachedWaVersion) {
    cachedWaVersion = (await fetchLatestWaWebVersion()).version;
  }
  const version = cachedWaVersion;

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

    // Don't hang forever if neither QR nor pairing code arrives
    setTimeout(finish, 30000);

    // Kill socket if nobody links within 3 min (QR/pair code expired)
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

        // Pairing code - once, and only if not already registered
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

        // Connected - send session ID
        if (connection === "open") {
          console.log("[wa] connected as", sock.user?.id);
          console.log(
            `[wa] session message flow started (builder=${msgBuilder})...`,
          );
          opened = true;
          clearTimeout(idle);
          try {
            console.log(
              "[wa] step 1/5: waiting 0.5s for connection to settle...",
            );
            await delay(500);

            const selfJid = selfJidFrom(sock);
            if (!selfJid) {
              throw new Error("sock.user.id is missing; cannot send auth");
            }
            console.log(
              "[wa] step 2/5: target = own jid",
              selfJid,
              selfJid !== sock.user?.id
                ? `(normalized from ${sock.user?.id})`
                : "",
            );

            const authFile = localAuthFile(auth, sessionId);
            console.log(
              "[wa] step 3/5: adapter =",
              authFile
                ? `file-based (${authFile.fileName}) — will send auth file as document`
                : "db/cloud — will send interactive message",
            );
            if (authFile) {
              try {
                await auth.saveCreds();
                await flushAuth(auth);
                console.log("[wa] credentials saved + flushed before send");
              } catch (e) {
                console.error(
                  "[wa] saveCreds/flushAuth failed (non-fatal):",
                  e.message,
                );
              }
              const fileData = readFileSync(authFile.path);
              console.log(
                `[wa] step 4/5: sending auth file ${authFile.path} (${fileData.length} bytes)...`,
              );
              await withTimeout(
                "auth file send",
                sock.sendMessage(selfJid, {
                  document: fileData,
                  mimetype: "application/json",
                  fileName: authFile.fileName,
                  caption: `🔐 WhatsApp Auth File (${authFile.adapter})\n\n⚠️ Do not share this file with anyone.`,
                }),
              );
              console.log("[wa] auth file sent ✓");
            } else {
              console.log(
                `[wa] step 4/5: sending interactive message (builder=${msgBuilder})...`,
              );
              try {
                if (msgBuilder === "v2") {
                  const mb2 = new ButtonV2(sock)
                    .setTitle("✅ WhatsApp Session Linked Via V2")
                    .setBody(
                      "Your session was created successfully.\n\n" +
                        `Session ID:\n${sessionId}`,
                    )
                    .setFooter(
                      "⚠️ Keep this ID private — anyone who has it can access this WhatsApp session.",
                    )
                    .addCopy("📋 Copy Session ID", sessionId);
                  await sendButtonMessage("v2 button send", sock, selfJid, mb2);
                } else {
                  const mb = new Button(sock)
                    .setTitle("✅ WhatsApp Session Linked Via V1")
                    .setBody(
                      "Your session was created successfully.\n\n" +
                        `Session ID:\n${sessionId}`,
                    )
                    .setFooter(
                      "⚠️ Keep this ID private — anyone who has it can access this WhatsApp session.",
                    )
                    .addCopy("📋 Copy Session ID", sessionId);
                  await sendButtonMessage("v1 button send", sock, selfJid, mb);
                }
                console.log(
                  "[wa] interactive message sent ✓ (with Copy Session ID button)",
                );
              } catch (e) {
                if (/\(relay\) timed out/.test(e.message)) {
                  // Relay timed out — the queued button message may still flush
                  // later, so sending the fallback could deliver both. Skip it:
                  // the user gets the button (late or not) or nothing, never both.
                  console.error(
                    "[wa] interactive message relay TIMED OUT:",
                    e.message,
                    "— skipping plain-text fallback to avoid a duplicate message",
                  );
                } else {
                  console.error(
                    "[wa] interactive message FAILED:",
                    e.message,
                    "— falling back to plain text...",
                  );
                  await withTimeout(
                    "plain-text fallback send",
                    sock.sendMessage(selfJid, {
                      text:
                        "✅ *WhatsApp Session Linked*\n\n" +
                        "Your session was created successfully.\n\n" +
                        `*Session ID:* \`${sessionId}\`\n\n` +
                        "⚠️ _Keep this ID private — anyone who has it can access this WhatsApp session._",
                    }),
                  );
                  console.log(
                    "[wa] plain-text fallback sent ✓ (with Session ID)",
                  );
                }
              }
            }

            console.log(
              "[wa] step 5/5: message delivered — final flush + closing socket...",
            );
            await delay(800);
            await flushAuth(auth);
            await sock.end(undefined);
            console.log("[wa] session message flow COMPLETE ✓");
            await sock.ws.close(undefined);
            console.log("[wa] session message flow COMPLETE ✓ with closed");
          } catch (e) {
            console.error("[wa] session message flow FAILED:", e.message);
            try {
              sock.end(undefined);
            } catch {}
          }
        }

        // Disconnect handling
        if (connection === "close") {
          clearTimeout(idle);
          const code = lastDisconnect?.error?.output?.statusCode;
          const is515 = code === 515;
          console.log(
            `[wa] connection closed (code=${code})${is515 ? " — restart required, reconnecting..." : ""}`,
          );

          await flushAuth(auth).catch(console.error);

          if (is515 || code === DisconnectReason.restartRequired) {
            console.log("[wa] restart required:", code);
            await closeAuth(auth).catch(console.error);
            await linkWhatsApp(
              mode,
              number,
              sessionId,
              null,
              authOptions,
              msgBuilder,
            ).catch(console.error);
          } else if (code === DisconnectReason.loggedOut) {
            console.log("[wa] logged out");
            await closeAuth(auth).catch(console.error);
          } else {
            await closeAuth(auth).catch(console.error);
          }
        }
      },
    );
  });
}

// ─────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────
const server = createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, "http://localhost");

  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS);
    return res.end();
  }

  try {
    const wantsHtml = (req.headers.accept || "").includes("text/html");
    if (
      req.method === "GET" &&
      (pathname === "/" ||
        pathname === "/pair" ||
        (pathname === "/qr" && wantsHtml))
    ) {
      try {
        return send(
          res,
          200,
          readFileSync(join("public", "index.html"), "utf-8"),
          "text/html",
        );
      } catch {
        return send(res, 500, { error: "index.html missing" });
      }
    }

    if (req.method === "POST" && pathname === "/pair") {
      const body = await readJson(req);
      const number = String(body?.number || "").replace(/[^0-9]/g, "");
      if (!number)
        return send(res, 400, { error: 'body: {"number":"919876543210"}' });

      const customSession = sanitizeSessionId(body?.sessionId);
      const authOptions = {
        adapter: String(body?.adapter || "").trim(),
        databaseUrl: String(body?.databaseUrl || "").trim(),
      };
      const msgBuilder = ["v1", "v2"].includes(
        String(body?.msgBuilder || "").toLowerCase(),
      )
        ? String(body.msgBuilder).toLowerCase()
        : null;

      const auth = customSession
        ? await acquireSessionAuth(customSession, authOptions)
        : null;
      const result = await linkWhatsApp(
        "pair",
        number,
        customSession,
        auth,
        authOptions,
        msgBuilder,
      );
      return send(res, 200, {
        pairingCode: result.pairingCode,
        sessionId: result.sessionId,
        note: result.pairingCode ? "code generated" : "code not generated",
      });
    }

    if (req.method === "GET" && pathname === "/qr") {
      const customSession = sanitizeSessionId(searchParams.get("sessionId"));
      const authOptions = {
        adapter: String(searchParams.get("adapter") || "").trim(),
        databaseUrl: String(searchParams.get("databaseUrl") || "").trim(),
      };
      const qrMsgBuilder = ["v1", "v2"].includes(
        String(searchParams.get("msgBuilder") || "").toLowerCase(),
      )
        ? String(searchParams.get("msgBuilder")).toLowerCase()
        : null;
      const auth = customSession
        ? await acquireSessionAuth(customSession, authOptions)
        : null;
      const result = await linkWhatsApp(
        "qr",
        null,
        customSession,
        auth,
        authOptions,
        qrMsgBuilder,
      );
      return send(res, 200, {
        qr: result.qr,
        sessionId: result.sessionId,
        note: result.qr ? "qr ready" : "qr not ready yet — retry",
      });
    }

    if (req.method === "GET" && pathname === "/health") {
      return send(res, 200, { ok: true, port: PORT });
    }

    return send(res, 404, { error: "not found" });
  } catch (e) {
    console.error(`${pathname} error:`, e.message);
    return send(res, e.status || 500, { error: e.message });
  }
});

server.listen(PORT, () => {
  console.log(`[api] http://localhost:${PORT}`);
  console.log(`[auth] ${authStorageLabel()}`);
  console.log("[wa] send-flow: step-by-step logs + 30s send timeouts ACTIVE");
});
