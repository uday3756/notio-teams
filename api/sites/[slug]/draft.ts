import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDraft, putDraft } from "../../../server/api-core.js";
import { refuseWrite } from "../../../server/lock.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const ownerSlug = String(req.query.slug ?? "");
  if (!ownerSlug) {
    res.status(400).json({ error: "Missing owner slug" });
    return;
  }

  try {
    if (req.method === "GET") {
      const result = await getDraft(ownerSlug);
      res.status(result.status).json(result.body);
      return;
    }

    if (req.method === "PUT" || req.method === "POST") {
      const result = refuseWrite(req.headers.authorization) ?? (await putDraft(ownerSlug, req.body));
      res.status(result.status).json(result.body);
      return;
    }

    res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : "Internal error" });
  }
}
