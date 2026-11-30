import { useEffect } from "react";
import type { SiteConfig } from "@shared/schema";

/**
 * Square icon for the browser tab. Priority: the owner's `faviconUrl`, then the
 * logo image, then the `logoText` wordmark rendered as an inline SVG — so a site
 * never shows a blank tab icon and never needs an asset to look finished.
 */
function faviconHref(site: SiteConfig): string | null {
  if (site.faviconUrl) return site.faviconUrl;
  if (site.business.logoUrl) return site.business.logoUrl;
  return null;
}

function wordmarkDataUri(site: SiteConfig): string | null {
  const text = site.business.logoText?.trim();
  if (!text) return null;
  const initials = text.slice(0, 4).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="%23334"/><text x="32" y="41" font-family="ui-sans-serif,system-ui,sans-serif" font-size="${initials.length > 2 ? 20 : 26}" font-weight="600" fill="%23fff" text-anchor="middle">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${svg}`;
}

export function useFavicon(site: SiteConfig | undefined, enabled = true) {
  useEffect(() => {
    if (!site || !enabled) return;

    const href = faviconHref(site) ?? wordmarkDataUri(site);
    if (!href) return;

    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    // A URL favicon gets a type hint; an SVG data URI is unambiguous already.
    if (!href.startsWith("data:")) link.removeAttribute("type");
    else link.type = "image/svg+xml";
    link.href = href;
  }, [site, enabled]);
}
