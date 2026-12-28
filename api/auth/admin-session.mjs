import { applyCors, requireAdmin, sendJson } from "../_lib/security.mjs";

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
  if (req.method !== "GET") return sendJson(res, 405, { error: "Método não permitido." });
  if (!(await requireAdmin(req, res))) return;
  return sendJson(res, 200, { authorized: true });
}
