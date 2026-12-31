import type { VercelRequest, VercelResponse } from "@vercel/node";
import { publish } from "../../../server/api-core.js";
import { refuseWrite } from "../../../server/lock.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed — publish is POST only" });
    return;
  }

  const refused = refuseWrite(req.headers.authorization);
  if (refused) {
    res.status(refused.status).json(refused.body);
    return;
  }

  const ownerSlug = String(req.query.slug ?? "");
  if (!ownerSlug) {
    res.status(400).json({ error: "Missing owner slug" });
    return;
  }

  try {
    const body = (req.body ?? {}) as { publishedBy?: string };
    const result = await publish(ownerSlug, { publishedBy: body.publishedBy });
    res.status(result.status).json(result.body);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : "Internal error" });
  }
}
