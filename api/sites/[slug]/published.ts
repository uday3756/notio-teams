import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getPublished } from "../../../server/api-core.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const ownerSlug = String(req.query.slug ?? "");
  if (!ownerSlug) {
    res.status(400).json({ error: "Missing owner slug" });
    return;
  }

  try {
    const result = await getPublished(ownerSlug);
    res.status(result.status).json(result.body);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : "Internal error" });
  }
}
