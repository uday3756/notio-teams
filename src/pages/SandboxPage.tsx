import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { orderedPages, resolveHomePage } from "@shared/schema";
import { SiteRenderer } from "../components/SiteRenderer";
import { useDraft } from "../lib/useDraft";

const EMBED_KEY = "notio-sandbox-embed";
const FRONT_DESK = "https://frontdesk.notiolive.com/storefront";

/** `?embed=1` sticks for the frame's session so in-site links (which drop the query) stay embedded. */
function useEmbedMode(requested: boolean): boolean {
  const [embed] = useState(() => {
    if (typeof window === "undefined") return requested;
    if (requested) window.sessionStorage.setItem(EMBED_KEY, "1");
    return requested || window.sessionStorage.getItem(EMBED_KEY) === "1";
  });
  return embed;
}

/** The saved draft, to look at. It is changed and published in Front Desk, which holds the key for it. */
export function SandboxPage() {
  const { ownerSlug, pageSlug, offeringId } = useParams();
  const [searchParams] = useSearchParams();
  const embed = useEmbedMode(searchParams.get("embed") === "1");
  const { site, error } = useDraft(ownerSlug);

  if (error && !site) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f4f1ec] px-6 text-center">
        <div>
          <h1 className="font-serif text-2xl font-semibold">Cannot open this sandbox</h1>
          <p className="mt-2 text-sm text-[#6b655c]">{error}</p>
          <Link to="/sandbox" className="mt-6 inline-block rounded-lg border border-[#ded7cb] px-4 py-2 text-sm">
            Back to drafts
          </Link>
        </div>
      </div>
    );
  }

  const page = site ? (site.pages.find((item) => item.slug === pageSlug) ?? resolveHomePage(site)) : undefined;
  const drawn =
    site && page ? (
      <SiteRenderer site={site} mode="sandbox" pageSlug={page.slug} offeringId={offeringId} basePath={`/sandbox/${ownerSlug}`} />
    ) : (
      <p className="p-6 text-sm text-[#6b655c]">Loading draft…</p>
    );

  // Front Desk's builder frames the sandbox and owns the editing UI, so the
  // embedded view is the site alone at the frame's full width.
  if (embed) return drawn;

  const pages = site ? orderedPages(site) : [];
  const path = page && !page.isHome ? `/${page.slug}` : "";

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#ded7cb] bg-[#f7f4ef] px-4 py-2.5 text-sm text-[#1c1a17]">
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">Draft</span>
        <p className="min-w-0 flex-1 basis-60">
          <strong>{site?.business.name ?? ownerSlug}</strong>. This is the saved draft, to look at. Change or publish it in
          Front Desk.
        </p>
        {pages.length > 1 ? (
          <nav aria-label="Pages of the draft" className="flex flex-wrap gap-1">
            {pages.map((item) => (
              <Link
                key={item.slug}
                to={`/sandbox/${ownerSlug}${item.isHome ? "" : `/${item.slug}`}`}
                aria-current={item.slug === page?.slug ? "page" : undefined}
                className={`rounded-lg px-3 py-2 font-medium ${
                  item.slug === page?.slug ? "bg-[#1f5f52] text-white" : "text-[#4f4a42] hover:bg-black/[0.05]"
                }`}
              >
                {item.title}
              </Link>
            ))}
          </nav>
        ) : null}
        <div className="flex gap-2">
          <Link to={`/s/${ownerSlug}${path}`} className="rounded-lg border border-[#ded7cb] bg-white px-3 py-2 font-medium">
            Live site
          </Link>
          <a href={FRONT_DESK} className="rounded-lg bg-[#1f5f52] px-3 py-2 font-semibold text-white">
            Open Front Desk
          </a>
        </div>
      </div>
      {drawn}
    </>
  );
}
