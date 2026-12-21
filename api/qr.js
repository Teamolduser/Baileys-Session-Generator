import {
  acquireSessionAuth,
  cors,
  linkWhatsApp,
  sanitizeSessionId,
} from "./_link.js";

export default async function handler(req, res) {
  cors(res);

  if (req.method === "OPTIONS") return res.status(204).end();

  if (req.method !== "GET") {
    return res.status(405).json({ error: "GET only" });
  }

  try {
    const q = new URL(req.url, "http://localhost").searchParams;
    const customSession = sanitizeSessionId(q.get("sessionId"));
    const authOptions = {
      adapter: String(q.get("adapter") || "").trim(),
      databaseUrl: String(q.get("databaseUrl") || "").trim(),
    };
    const auth = customSession
      ? await acquireSessionAuth(customSession, authOptions)
      : null;
    const result = await linkWhatsApp(
      "qr",
      null,
      customSession,
      auth,
      authOptions,
    );
    return res.status(200).json({
      qr: result.qr,
      sessionId: result.sessionId,
      note: result.qr ? "qr ready" : "qr not ready yet — retry",
    });
  } catch (e) {
    console.error("/qr error:", e.message);
    return res.status(e.status || 500).json({ error: e.message });
  }
}
