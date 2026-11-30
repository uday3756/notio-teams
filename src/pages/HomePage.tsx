import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

interface SiteSummary {
  ownerSlug: string;
  businessName: string;
  themeId: string | null;
  pageCount: number;
  hasDraft: boolean;
  hasPublished: boolean;
  publishedAt: string | null;
}

interface SitesResponse {
  store: "fs" | "github";
  sites: SiteSummary[];
}

function StatusPill({ published }: { published: boolean }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${
        published ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
      }`}
    >
      {published ? "Published" : "Draft only"}
    </span>
  );
}

export function HomePage({ sandboxMode = false }: { sandboxMode?: boolean }) {
  const [data, setData] = useState<SitesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/sites")
      .then(async (res) => {
        if (!res.ok) throw new Error(`Could not list sites (${res.status})`);
        return (await res.json()) as SitesResponse;
      })
      .then(setData)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Unknown error"));
  }, []);

  return (
    <div className="min-h-screen bg-[#fbf9f6] text-[#1c1a17]">
      <header className="border-b border-[#e6e0d6]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#1f5f52] text-sm font-semibold text-[#fdfcf9]">
              N
            </span>
            <span className="font-serif text-lg font-semibold">Notio Teams</span>
          </div>
          <Link
            to="/sandbox"
            className="rounded-full border border-[#e6e0d6] px-3 py-1 text-xs text-[#6b655c] hover:text-[#1c1a17]"
          >
            Sandbox previews
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#1f5f52]">
          {sandboxMode ? "Draft previews" : "Published sites"}
        </p>
        <h1 className="mt-4 max-w-2xl font-serif text-4xl leading-tight font-semibold tracking-tight text-balance">
          {sandboxMode
            ? "Every owner's draft, exactly as they are building it."
            : "Owner storefronts published from NotioX Front Desk."}
        </h1>
        <p className="mt-4 max-w-xl text-[#6b655c]">
          {sandboxMode
            ? "Open a draft to edit content in place and publish when it is ready. Public visitors never see this."
            : "Only snapshots an owner has published appear below. Each site shows the offerings live at publish time."}
        </p>

        <div className="mt-10">
          {error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</p>
          ) : !data ? (
            <p className="text-sm text-[#6b655c]">Loading sites…</p>
          ) : data.sites.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#e6e0d6] p-10 text-center text-sm text-[#6b655c]">
              No owner sites yet. Create one with the publish API.
            </p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {data.sites.map((site) => (
                <li
                  key={site.ownerSlug}
                  className="flex flex-col gap-4 rounded-2xl border border-[#e6e0d6] bg-white p-6"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-xl font-semibold">{site.businessName}</h2>
                      <p className="mt-1 font-mono text-xs text-[#6b655c]">/{site.ownerSlug}</p>
                    </div>
                    <StatusPill published={site.hasPublished} />
                  </div>

                  <p className="text-xs text-[#6b655c]">
                    Theme <span className="font-medium">{site.themeId ?? "—"}</span>
                    {site.pageCount > 0 ? ` · ${site.pageCount} ${site.pageCount === 1 ? "page" : "pages"}` : ""}
                    {site.publishedAt
                      ? ` · published ${new Date(site.publishedAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "Asia/Kolkata",
                        })} IST`
                      : " · never published"}
                  </p>

                  <div className="mt-auto flex flex-wrap gap-2">
                    <Link
                      to={`/sandbox/${site.ownerSlug}`}
                      className="rounded-lg border border-[#e6e0d6] px-3 py-1.5 text-sm font-medium hover:bg-black/[0.03]"
                    >
                      Sandbox
                    </Link>
                    {site.hasPublished ? (
                      <Link
                        to={`/s/${site.ownerSlug}`}
                        className="rounded-lg bg-[#1f5f52] px-3 py-1.5 text-sm font-medium text-[#fdfcf9] hover:opacity-90"
                      >
                        View live site
                      </Link>
                    ) : (
                      <span className="rounded-lg px-3 py-1.5 text-sm text-[#6b655c]">Not published</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {data ? (
          <p className="mt-10 text-xs text-[#6b655c]">
            Storage backend: <code className="font-mono">{data.store}</code>
          </p>
        ) : null}
      </main>
    </div>
  );
}
