import { useEffect, useMemo } from "react";
import type { SiteConfig } from "@shared/schema";
import { resolveHomePage } from "@shared/schema";
import { createSiteContext, fallbackTheme, getTheme, resolveTokens, themeCssVars, type RenderMode } from "@themes/index";
import { Footer } from "@themes/default/sections/Footer";
import { PageNav } from "./PageNav";
import { SitePopup } from "./SitePopup";
import { useFavicon } from "../lib/useFavicon";

export interface SiteRendererProps {
  site: SiteConfig;
  mode: RenderMode;
  /** Page slug; omitted or unknown falls back to the site's home page. */
  pageSlug?: string;
  /** Site root, e.g. `/s/raju-patel`. Derived from the owner slug. */
  basePath?: string;
  /** Keep document title in sync (published route only). */
  syncTitle?: boolean;
  /** Render this offering's detail page instead of a page's sections. */
  offeringId?: string;
}

/**
 * Renders one page of a `SiteConfig` with its theme: site header, the page's ordered
 * sections, the site footer, then the pop-up. Section order is array order, so the
 * builder controls layout by moving entries.
 */
export function SiteRenderer({ site, mode, pageSlug, basePath, syncTitle = false, offeringId }: SiteRendererProps) {
  const theme = getTheme(site.theme.id);
  const tokens = resolveTokens(theme.tokens, site.theme.overrides);

  const home = resolveHomePage(site);
  const page = (pageSlug ? site.pages.find((item) => item.slug === pageSlug) : undefined) ?? home;
  const root = basePath ?? `/s/${site.ownerSlug}`;

  const context = useMemo(() => createSiteContext(site, page, root), [site, page, root]);
  const offering = offeringId ? site.offerings.find((item) => item.id === offeringId) : undefined;
  const OfferingDetail = theme.offeringDetail ?? fallbackTheme.offeringDetail;

  // The favicon belongs to the owner's site, not to the sandbox editor chrome.
  useFavicon(site, mode === "published");

  useEffect(() => {
    if (!syncTitle) return;
    if (offering) {
      document.title = `${offering.title} · ${site.business.name}`;
      return;
    }
    const seo = page.seo ?? site.seo;
    document.title = seo?.title ?? (page.isHome ? site.business.name : `${page.title} · ${site.business.name}`);
    const description = seo?.description;
    if (description) {
      let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "description";
        document.head.appendChild(meta);
      }
      meta.content = description;
    }
    const shareImage = site.seo?.imageUrl || site.business.logoUrl;
    if (shareImage) {
      for (const property of ["og:image", "twitter:image"]) {
        let meta = document.querySelector<HTMLMetaElement>(`meta[property="${property}"], meta[name="${property}"]`);
        if (!meta) {
          meta = document.createElement("meta");
          if (property.startsWith("og:")) meta.setAttribute("property", property);
          else meta.name = property;
          document.head.appendChild(meta);
        }
        meta.content = shareImage;
      }
    }
  }, [site, page, syncTitle, offering]);

  return (
    <div
      style={{
        ...themeCssVars(tokens),
        background: "var(--c-bg)",
        color: "var(--c-text)",
        fontFamily: "var(--f-body)",
      }}
      className="min-h-screen antialiased"
      data-theme={theme.id}
      data-mode={mode}
      data-page={offeringId ? undefined : page.slug}
      data-offering={offeringId}
    >
      <PageNav site={site} context={context} />

      {offeringId ? (
        offering && OfferingDetail ? (
          <OfferingDetail site={site} offering={offering} tokens={tokens} mode={mode} context={context} />
        ) : (
          <div className="mx-auto max-w-xl px-6 py-24 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--c-primary)" }}>
              Offering not found
            </p>
            <h1 className="mt-4 text-3xl font-semibold" style={{ fontFamily: "var(--f-heading)" }}>
              This offering is no longer listed.
            </h1>
            <a href={root} className="mt-8 inline-block text-sm font-semibold underline" style={{ color: "var(--c-primary)" }}>
              See all offerings
            </a>
          </div>
        )
      ) : null}

      {offeringId ? null : page.sections.map((section) => {
        if (section.hidden) return null;
        const Section = theme.sections[section.type];
        if (!Section) return null;
        return (
          <Section
            key={section.id}
            site={site}
            page={page}
            section={section}
            tokens={tokens}
            mode={mode}
            context={context}
          />
        );
      })}

      <Footer site={site} tokens={tokens} mode={mode} context={context} />

      <SitePopup popup={site.popup} ownerSlug={site.ownerSlug} mode={mode} context={context} />
    </div>
  );
}
