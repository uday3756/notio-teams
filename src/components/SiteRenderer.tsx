import { useEffect, useMemo } from "react";
import type { SiteConfig } from "@shared/schema";
import { resolveHomePage } from "@shared/schema";
import { createSiteContext, getTheme, resolveTokens, themeCssVars, type RenderMode } from "@themes/index";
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
}

/**
 * Renders one page of a `SiteConfig` with its theme: page nav, the page's ordered
 * sections, the site footer, then the pop-up. Section order is array order, so the
 * builder controls layout by moving entries.
 */
export function SiteRenderer({ site, mode, pageSlug, basePath, syncTitle = false }: SiteRendererProps) {
  const theme = getTheme(site.theme.id);
  const tokens = resolveTokens(theme.tokens, site.theme.overrides);

  const home = resolveHomePage(site);
  const page = (pageSlug ? site.pages.find((item) => item.slug === pageSlug) : undefined) ?? home;
  const root = basePath ?? `/s/${site.ownerSlug}`;

  const context = useMemo(() => createSiteContext(site, page, root), [site, page, root]);

  // The favicon belongs to the owner's site, not to the sandbox editor chrome.
  useFavicon(site, mode === "published");

  useEffect(() => {
    if (!syncTitle) return;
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
  }, [site, page, syncTitle]);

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
      data-page={page.slug}
    >
      <PageNav site={site} context={context} />

      {page.sections.map((section) => {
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
