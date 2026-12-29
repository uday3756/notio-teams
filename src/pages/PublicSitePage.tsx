import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { PublishedSnapshot } from "@shared/schema";
import { SiteRenderer } from "../components/SiteRenderer";
import { useGoogleAnalytics } from "../lib/useGoogleAnalytics";

export function PublicSitePage() {
  const { ownerSlug, pageSlug, offeringId } = useParams();
  const [snapshot, setSnapshot] = useState<PublishedSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState(0);
  // Published snapshot only, so sandbox previews are never counted as visits.
  useGoogleAnalytics(snapshot?.config.analytics?.googleMeasurementId);

  useEffect(() => {
    if (!ownerSlug) return;
    let active = true;
    setSnapshot(null);
    setError(null);

    fetch(`/api/sites/${ownerSlug}/published`)
      .then(async (res) => {
        if (active) setStatus(res.status);
        const body = (await res.json()) as PublishedSnapshot & { error?: string };
        if (!res.ok) throw new Error(body.error ?? `Could not load site (${res.status})`);
        return body;
      })
      .then((body) => {
        if (active) setSnapshot(body);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Unknown error");
      });

    return () => {
      active = false;
    };
  }, [ownerSlug]);

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#fbf9f6] px-6 text-center">
        <div className="max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#1f5f52]">
            {status === 404 ? "Not published" : "Something went wrong"}
          </p>
          <h1 className="mt-4 font-serif text-3xl font-semibold text-balance">
            {status === 404 ? `No live site at /${ownerSlug} yet.` : "We could not load this site."}
          </h1>
          <p className="mt-3 text-sm text-[#6b655c]">
            {status === 404
              ? "The owner has not published their storefront. If you are the owner, check the draft in the sandbox."
              : error}
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link
              to={`/sandbox/${ownerSlug}`}
              className="rounded-xl bg-[#1f5f52] px-5 py-2.5 text-sm font-semibold text-[#fdfcf9]"
            >
              Open sandbox
            </Link>
            <Link to="/" className="rounded-xl border border-[#e6e0d6] px-5 py-2.5 text-sm font-semibold">
              All sites
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#fbf9f6] text-sm text-[#6b655c]">
        Loading site…
      </div>
    );
  }

  const pageExists = pageSlug ? snapshot.config.pages.some((page) => page.slug === pageSlug) : true;

  // Public route: render the published snapshot only. No owner chrome here —
  // the sandbox link belongs to the editor, not to visitors.
  if (!pageExists) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#fbf9f6] px-6 text-center">
        <div className="max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#1f5f52]">Page not found</p>
          <h1 className="mt-4 font-serif text-3xl font-semibold text-balance">
            This site has no page called “{pageSlug}”.
          </h1>
          <div className="mt-8 flex justify-center gap-3">
            <Link
              to={`/s/${ownerSlug}`}
              className="rounded-xl bg-[#1f5f52] px-5 py-2.5 text-sm font-semibold text-[#fdfcf9]"
            >
              Go to the home page
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SiteRenderer
      site={snapshot.config}
      mode="published"
      pageSlug={pageSlug}
      offeringId={offeringId}
      basePath={`/s/${ownerSlug}`}
      syncTitle
    />
  );
}
