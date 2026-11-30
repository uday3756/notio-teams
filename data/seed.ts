import { readFileSync } from "node:fs";

/**
 * Build-time copy of the seed data, read from disk relative to this module so it
 * works unchanged under `vite dev` (TypeScript sources) and inside the Vercel
 * function bundle, where `filePathMap` in vercel.json places `data/owners/**`
 * next to this file.
 *
 * A fresh deploy can therefore render the demo sites before a writable backend
 * is configured. Runtime writes never touch this — see `server/store.ts`.
 */

function load(relativePath: string): unknown | null {
  try {
    return JSON.parse(readFileSync(new URL(relativePath, import.meta.url), "utf8")) as unknown;
  } catch {
    return null;
  }
}

export const seed: Record<string, Record<string, unknown>> = {
  "raju-patel": {
    draft: load("./owners/raju-patel/draft.json"),
    published: load("./owners/raju-patel/published.json"),
  },
  "mira-clinic": {
    draft: load("./owners/mira-clinic/draft.json"),
    published: load("./owners/mira-clinic/published.json"),
  },
  "verde-studio": {
    draft: load("./owners/verde-studio/draft.json"),
    published: load("./owners/verde-studio/published.json"),
  },
};

export const seedOwners = Object.keys(seed).sort();

export function seedRead(ownerSlug: string, kind: string): unknown | null {
  return seed[ownerSlug]?.[kind] ?? null;
}
