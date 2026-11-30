import type { VercelRequest, VercelResponse } from "@vercel/node";
import { themeManifest } from "../server/api-core.js";

export default function handler(_req: VercelRequest, res: VercelResponse) {
  const result = themeManifest();
  res.status(result.status).json(result.body);
}
