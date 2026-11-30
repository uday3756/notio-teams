import miraDraft from "./owners/mira-clinic/draft.json";
import rajuDraft from "./owners/raju-patel/draft.json";

/**
 * Build-time copy of the seed data. Vercel bundles this into the serverless
 * function, so a fresh deploy can render the demo sites before anyone configures
 * a writable backend. Runtime writes never touch this — see `server/store.ts`.
 */
export const seed: Record<string, Record<string, unknown>> = {
  "raju-patel": { draft: rajuDraft },
  "mira-clinic": { draft: miraDraft },
};

export const seedOwners = Object.keys(seed).sort();

export function seedRead(ownerSlug: string, kind: string): unknown | null {
  return seed[ownerSlug]?.[kind] ?? null;
}
