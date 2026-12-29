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
      if (!site.offerings.some((item) => item.id === target.offeringId)) return pagePath;
      return joinHash(offeringPath(basePath, target.offeringId ?? ""), target.hash);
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

export function offeringPath(basePath: string, offeringId: string): string {
  return `${basePath}/offerings/${encodeURIComponent(offeringId)}`;
}

/**
 * Published sites send the visitor to Front Desk to pick an open time.
 * The sandbox keeps the contact form so a preview does not create a request.
 */
export function bookingHref(
  site: SiteConfig,
  basePath: string,
  offeringId: string,
  planId?: string,
): string {
  const desk = (import.meta.env.VITE_FRONTDESK_URL || "https://notiox-frontdesk.vercel.app").replace(/\/+$/, "");
  const params = new URLSearchParams();
  if (planId) params.set("plan", planId);
  const query = params.toString();
  // Published sites send the visitor to Front Desk to pick an open time.
  // The sandbox keeps the contact form so a preview does not create a request.
  if (!basePath.startsWith("/sandbox")) {
    return `${desk}/request/${encodeURIComponent(site.ownerSlug)}/${encodeURIComponent(offeringId)}${query ? `?${query}` : ""}`;
  }
  const offering = site.offerings.find((item) => item.id === offeringId);
  const contactPage = site.pages.find((page) => page.sections.some((s) => s.type === "contact" && !s.hidden));
  const page = contactPage ?? site.pages.find((item) => item.isHome) ?? site.pages[0];
  const path = !page || page.isHome ? basePath : `${basePath}/${page.slug}`;
  const contact = new URLSearchParams({ offering: offeringId, intent: offering?.action ?? "book" });
  if (planId) contact.set("plan", planId);
  return `${path}?${contact.toString()}#contact`;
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
    offeringHref: (id) => offeringPath(basePath, id),
    bookingHref: (offeringId, planId) => bookingHref(site, basePath, offeringId, planId),
  };
}
