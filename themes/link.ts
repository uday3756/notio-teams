import type { LinkTarget, SiteConfig } from "@shared/schema";
import type { SiteContext } from "./types";

export interface HrefOptions {
  /** Site root, e.g. `/s/raju-patel` — home page resolves to exactly this. */
  basePath: string;
  /** Path of the page currently rendering, e.g. `/s/raju-patel/about`. */
  pagePath: string;
}

function joinHash(path: string, hash: string | undefined): string {
  if (!hash) return path;
  const trimmed = hash.startsWith("#") ? hash : `#${hash}`;
  return `${path}${trimmed}`;
}

/**
 * One resolver for every button on the site, so a link written in the builder
 * behaves the same in the hero, a column, the footer and the pop-up.
 */
export function resolveLinkHref(
  target: LinkTarget | undefined,
  site: SiteConfig,
  { basePath, pagePath }: HrefOptions,
): string {
  if (!target) return "#";

  switch (target.kind) {
    case "offering": {
      const offering = site.offerings.find((item) => item.id === target.offeringId);
      const intent = offering?.action ?? "book";
      const query = `?offering=${encodeURIComponent(target.offeringId ?? "")}&intent=${intent}`;
      // Booking is a stub: every offering action lands on the page's contact section.
      return `${pagePath}${query}#contact`;
    }
    case "page": {
      const page = site.pages.find((item) => item.slug === target.pageSlug);
      if (!page) return pagePath;
      const path = page.isHome ? basePath : `${basePath}/${page.slug}`;
      return joinHash(path, target.hash);
    }
    case "contact":
      return joinHash(pagePath, target.hash ?? "#contact");
    case "url":
    default:
      return target.href ?? "#";
  }
}

export function isExternalHref(href: string): boolean {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href);
}

export function createSiteContext(
  site: SiteConfig,
  page: SiteContext["page"],
  basePath: string,
): SiteContext {
  const pagePath = page.isHome ? basePath : `${basePath}/${page.slug}`;
  const options: HrefOptions = { basePath, pagePath };

  return {
    site,
    page,
    basePath,
    pagePath,
    href: (target) => resolveLinkHref(target, site, options),
    offeringById: (id) => site.offerings.find((offering) => offering.id === id),
  };
}
