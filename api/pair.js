import {
  acquireSessionAuth,
  cors,
  linkWhatsApp,
  sanitizeSessionId,
} from "./_link.js";

export default async function handler(req, res) {
  cors(res);

  if (req.method === "OPTIONS") return res.status(204).end();

  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST only" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const number = String(body?.number || "").replace(/[^0-9]/g, "");
    if (!number) {
      return res.status(400).json({ error: 'body: {"number":"919876543210"}' });
    }

    const customSession = sanitizeSessionId(body?.sessionId);
    const authOptions = {
      adapter: String(body?.adapter || "").trim(),
      databaseUrl: String(body?.databaseUrl || "").trim(),
    };
    const auth = customSession
      ? await acquireSessionAuth(customSession, authOptions)
      : null;
    const result = await linkWhatsApp(
      "pair",
      number,
      customSession,
      auth,
      authOptions,
    );
    return res.status(200).json({
      pairingCode: result.pairingCode,
      sessionId: result.sessionId,
      note: result.pairingCode ? "code generated" : "code not generated",
    });
  } catch (e) {
    console.error("/pair error:", e.message);
    return res.status(e.status || 500).json({ error: e.message });
  }
}
