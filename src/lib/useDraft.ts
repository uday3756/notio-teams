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

export function useDraft(ownerSlug: string | undefined) {
  const [site, setSite] = useState<SiteConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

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

  async function save(next: SiteConfig) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/sites/${next.ownerSlug}/draft`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      const body = (await res.json()) as { error?: string; savedAt?: string };
      if (!res.ok) throw new Error(body.error ?? `Save failed (${res.status})`);
      setSite(next);
      setSavedAt(body.savedAt ?? new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSaving(false);
    }
  }

  return { site, error, saving, savedAt, save, reload: () => ownerSlug && fetchDraft(ownerSlug).then(setSite) };
}
