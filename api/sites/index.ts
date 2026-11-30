import type { VercelRequest, VercelResponse } from "@vercel/node";
import { listSites } from "../../server/api-core.js";

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  try {
    const result = await listSites();
    res.status(result.status).json(result.body);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : "Internal error" });
  }
}
