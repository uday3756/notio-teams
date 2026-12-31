import { createHash, timingSafeEqual } from "node:crypto";
import type { ApiResult } from "./api-core.js";

/**
 * Only Front Desk may save or publish. It sends `Authorization: Bearer <NOTIO_TEAMS_KEY>`, and the
 * same key is set here. Without a proper key set here nobody can write, so a missing one is noticed
 * at once instead of leaving every website open.
 */
const SHORTEST_KEY = 32;

const refuse = (status: number, reason: "not-set" | "none" | "wrong", error: string): ApiResult => ({
  status,
  body: { error, code: "locked", reason },
});

/** Compares digests, so the time it takes says nothing about the key or its length. */
function same(a: string, b: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

/**
 * The answer for a caller who may not write, or null when they may. `open` is for `npm run dev` with
 * files on this computer: there a key is asked for only when one is set.
 */
export function refuseWrite(authorization: string | undefined, open = false): ApiResult | null {
  const key = (process.env.NOTIO_TEAMS_KEY ?? "").trim();
  if (!key && open) return null;
  if (key.length < SHORTEST_KEY) {
    return refuse(503, "not-set", `Saving is switched off: NOTIO_TEAMS_KEY is missing here or shorter than ${SHORTEST_KEY} characters.`);
  }
  const sent = /^Bearer\s+(.+)$/i.exec(authorization ?? "")?.[1]?.trim();
  if (!sent) return refuse(401, "none", "Only Front Desk can save or publish a website.");
  return same(sent, key) ? null : refuse(401, "wrong", "Only Front Desk can save or publish a website. This key is not the right one.");
}
