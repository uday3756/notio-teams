import { useCallback, useEffect, useRef, useState } from "react";
import { migrateSiteConfig, siteConfigSchema, type SiteConfig } from "@shared/schema";
import { PREVIEW_VERSION, type PreviewSays, type PreviewShow } from "@shared/preview";

export type Shown = Omit<PreviewShow, "nx" | "type" | "site"> & { site: SiteConfig };

const FRONT_DESK = [
  "https://frontdesk.notiolive.com",
  "https://notiox-frontdesk.vercel.app",
  "https://notiox-frontdesk1.vercel.app",
];

/** Only Front Desk may tell this page what to show. More can be added with VITE_FRONTDESK_ORIGINS. */
function isFrontDesk(origin: string): boolean {
  const more = String(import.meta.env.VITE_FRONTDESK_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  if (FRONT_DESK.includes(origin) || more.includes(origin)) return true;
  return import.meta.env.DEV && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

type Issue = { code?: string; path: PropertyKey[]; errors?: Issue[][] };

function valueAt(root: unknown, path: PropertyKey[]): unknown {
  return path.reduce<unknown>((at, key) => (at as Record<PropertyKey, unknown> | undefined)?.[key], root);
}

/**
 * The draft while it is being typed. A heading that was just cleared breaks the schema, and the
 * preview must not freeze for that, so missing words are read as a blank.
 */
export function readDraft(raw: unknown): SiteConfig | null {
  const draft = migrateSiteConfig(structuredClone(raw));
  for (let round = 0; round < 3; round += 1) {
    const parsed = siteConfigSchema.safeParse(draft);
    if (parsed.success) return parsed.data;
    let filled = false;
    const fill = (issue: Issue, base: PropertyKey[]) => {
      const path = [...base, ...issue.path];
      if (issue.code === "invalid_union") {
        issue.errors?.[0]?.forEach((inner) => fill(inner, path));
        return;
      }
      const holder = valueAt(draft, path.slice(0, -1)) as Record<PropertyKey, unknown> | undefined;
      const key = path.at(-1);
      if (!holder || typeof holder !== "object" || key === undefined) return;
      if (holder[key] === "" || holder[key] === undefined) {
        holder[key] = " ";
        filled = true;
      }
    };
    (parsed.error.issues as Issue[]).forEach((issue) => fill(issue, []));
    if (!filled) return null;
  }
  return null;
}

/**
 * Lets Front Desk's builder drive this page. `hold` keeps the words on screen while the owner types in
 * the page itself, because drawing them again would move the cursor. `release` shows the newest draft.
 */
export function useLivePreview() {
  const [shown, setShown] = useState<Shown | null>(null);
  const builder = useRef("");
  const holding = useRef(false);
  const newest = useRef<Shown | null>(null);

  useEffect(() => {
    if (window.parent === window) return;
    const hear = (event: MessageEvent) => {
      const said = event.data as PreviewShow | null;
      if (event.source !== window.parent || said?.nx !== "preview" || said.type !== "show") return;
      if (!isFrontDesk(event.origin)) return;
      if (!builder.current) window.parent.postMessage({ nx: "preview", type: "following" }, event.origin);
      builder.current = event.origin;
      const site = readDraft(said.site);
      if (!site) {
        tell({ type: "problem", text: "The preview could not read this draft." });
        return;
      }
      const { page, mode, pick, names, scale, seek } = said;
      newest.current = { site, page, mode, pick, names: names ?? {}, scale: scale || 1, seek: seek || 0 };
      const next = newest.current;
      setShown((now) => (holding.current && now ? { ...next, site: now.site } : next));
    };
    const tell = (says: PreviewSays) => window.parent.postMessage({ nx: "preview", ...says }, builder.current || "*");
    window.addEventListener("message", hear);
    // Says nothing about the site, so it may go to whoever framed this page.
    window.parent.postMessage({ nx: "preview", type: "ready", version: PREVIEW_VERSION } satisfies PreviewSays & { nx: string }, "*");
    return () => window.removeEventListener("message", hear);
  }, []);

  const say = useCallback((says: PreviewSays) => {
    if (builder.current) window.parent.postMessage({ nx: "preview", ...says }, builder.current);
  }, []);
  const hold = useCallback(() => {
    holding.current = true;
  }, []);
  const release = useCallback(() => {
    holding.current = false;
    if (newest.current) setShown(newest.current);
  }, []);

  return { shown, say, hold, release };
}
