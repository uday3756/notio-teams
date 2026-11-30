import { navPages, type SiteConfig } from "@shared/schema";
import type { SiteContext } from "@themes/types";

/** Top navigation across the site's pages. Renders nothing for single-page sites. */
export function PageNav({ site, context }: { site: SiteConfig; context: SiteContext }) {
  const pages = navPages(site);
  if (pages.length <= 1) return null;

  return (
    <nav
      className="sticky top-0 z-30 border-b backdrop-blur"
      style={{
        borderColor: "var(--c-border)",
        background: "color-mix(in srgb, var(--c-bg) 88%, transparent)",
      }}
      aria-label="Pages"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-1 gap-y-2 px-6 py-3">
        <a
          href={context.basePath}
          className="mr-3 inline-flex items-center gap-2 text-sm font-semibold"
          style={{ fontFamily: "var(--f-heading)" }}
        >
          {site.business.logoUrl ? (
            <img src={site.business.logoUrl} alt="" className="h-6 w-auto" />
          ) : site.business.logoText ? (
            <span
              className="grid h-7 w-7 place-items-center rounded-md text-[11px]"
              style={{ background: "var(--c-primary)", color: "var(--c-primary-text)" }}
            >
              {site.business.logoText}
            </span>
          ) : null}
          <span className="truncate">{site.business.name}</span>
        </a>

        <ul className="flex flex-wrap items-center gap-1">
          {pages.map((page) => {
            const active = page.slug === context.page.slug;
            return (
              <li key={page.slug}>
                <a
                  href={page.isHome ? context.basePath : `${context.basePath}/${page.slug}`}
                  className="inline-block rounded-lg px-3 py-1.5 text-sm transition hover:opacity-80"
                  style={{
                    color: active ? "var(--c-primary-text)" : "var(--c-muted)",
                    background: active ? "var(--c-primary)" : "transparent",
                    fontWeight: active ? 600 : 500,
                  }}
                  aria-current={active ? "page" : undefined}
                >
                  {page.title}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
