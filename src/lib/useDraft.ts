import { useEffect, useState } from "react";
import type { SiteConfig } from "@shared/schema";

async function fetchDraft(ownerSlug: string): Promise<SiteConfig> {
  const res = await fetch(`/api/sites/${ownerSlug}/draft`);
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Could not load draft (${res.status})`);
  }
  return (await res.json()) as SiteConfig;
}

/** The saved draft, to look at. Only Front Desk can change it. */
export function useDraft(ownerSlug: string | undefined) {
  const [site, setSite] = useState<SiteConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ownerSlug) return;
    let active = true;
    setSite(null);
    setError(null);
    fetchDraft(ownerSlug)
      .then((draft) => {
        if (active) setSite(draft);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Unknown error");
      });
    return () => {
      active = false;
    };
  }, [ownerSlug]);

  return { site, error };
}
