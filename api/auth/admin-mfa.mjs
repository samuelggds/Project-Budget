import { applyCors, requireAdmin, sendJson } from "../_lib/security.mjs";

// Installed Tauri clients check this route before mounting the app and its updater.
// Only translate admin authorization into their existing status response.
export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
  if (req.method !== "POST") return sendJson(res, 405, { error: "Método não permitido." });

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); }
    catch { return sendJson(res, 400, { error: "Requisição inválida." }); }
  }
  if (body?.action !== "status") {
    return sendJson(res, 410, { error: "Reabra o MG Orçamentos para entrar com e-mail e senha." });
  }
  if (!(await requireAdmin(req, res))) return;

  // UI timer only. This neither issues a grant nor extends the Supabase session.
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  return sendJson(res, 200, { verified: true, expiresAt });
}
