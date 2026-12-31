import { navPages } from "@shared/schema";
import type { SectionProps } from "../../types";
import { LinkButton } from "../../parts";

/**
 * Site-wide footer, rendered under every page. Links use the same `LinkTarget`
 * shape as everything else, so page/offering targets stay inside the site.
 */
export function Footer({ site, tokens, context }: Omit<SectionProps, "section" | "page">) {
  const footer = site.footer ?? { note: "", links: [], showContact: true };
  const year = new Date().getFullYear();
  const pages = navPages(site);

  return (
    <footer data-piece="footer">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 text-sm md:flex-row md:items-start md:justify-between">
        <div className="space-y-1">
          <p className="font-semibold" style={{ fontFamily: "var(--f-heading)" }}>
            {site.business.name}
          </p>
          {footer.note ? <p style={{ color: "var(--c-muted)" }}>{footer.note}</p> : null}
          {footer.showContact ? (
            <p style={{ color: "var(--c-muted)" }}>
              {[site.business.location, site.business.contactPhone, site.business.contactEmail]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-4 md:items-end">
          {pages.length > 1 || footer.links.length > 0 ? (
            <nav className="flex flex-wrap gap-x-5 gap-y-2">
              {pages.map((page) => {
                const active = page.slug === context.page.slug;
                return (
                  <a
                    key={page.slug}
                    href={page.isHome ? context.basePath : `${context.basePath}/${page.slug}`}
                    className="hover:underline"
                    style={{ color: active ? "var(--c-text)" : "var(--c-muted)" }}
                    aria-current={active ? "page" : undefined}
                  >
                    {page.title}
                  </a>
                );
              })}
              {footer.links.map((link, index) => (
                <LinkButton key={`${link.label}-${index}`} target={link} context={context} tokens={tokens} variant="link" />
              ))}
            </nav>
          ) : null}
          <p className="text-xs" style={{ color: "var(--c-muted)" }}>
            &copy; {year} {site.business.name}. Powered by Notio Teams.
          </p>
        </div>
      </div>
    </footer>
  );
}
