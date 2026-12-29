import { readFile } from "node:fs/promises";
import path from "node:path";
import { getPublished } from "./api-core.js";
import type { PublishedSnapshot, SiteConfig } from "../shared/schema.js";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function absoluteUrl(value: string | undefined, origin: string) {
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/")) return `${origin}${value}`;
  return "";
}

export function shareTags(site: SiteConfig, pageSlug: string | undefined, origin: string, pageUrl: string) {
  const page = pageSlug ? site.pages.find((item) => item.slug === pageSlug) : site.pages.find((item) => item.isHome);
  const title = page?.seo?.title || site.seo?.title || site.business.name;
  const description = page?.seo?.description || site.seo?.description || site.business.tagline || site.business.name;
  const image = absoluteUrl(site.seo?.imageUrl || site.business.logoUrl, origin);
  const icon = absoluteUrl(site.faviconUrl || site.business.logoUrl, origin);
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${escapeHtml(pageUrl)}" />`,
    `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
  ];
  if (image) {
    tags.push(`<meta property="og:image" content="${escapeHtml(image)}" />`);
    tags.push(`<meta name="twitter:image" content="${escapeHtml(image)}" />`);
  }
  if (icon) tags.push(`<link rel="icon" href="${escapeHtml(icon)}" />`);
  return tags.join("\n    ");
}

export function injectShareTags(html: string, tags: string) {
  const withoutTitle = html.replace(/<title>[\s\S]*?<\/title>/i, "");
  const withoutDescription = withoutTitle.replace(/<meta\s+name="description"[^>]*>/i, "");
  return withoutDescription.replace(/<\/head>/i, `    ${tags}\n  </head>`);
}

export async function publishedSite(ownerSlug: string): Promise<SiteConfig | null> {
  const result = await getPublished(ownerSlug);
  if (result.status !== 200) return null;
  return (result.body as PublishedSnapshot).config;
}

export async function readIndexHtml(root: string, preferBuilt = false) {
  const candidates = preferBuilt
    ? [path.join(root, "dist", "index.html"), path.join(root, "index.html")]
    : [path.join(root, "index.html"), path.join(root, "dist", "index.html")];
  for (const file of candidates) {
    try {
      return await readFile(file, "utf8");
    } catch {
      /* try the next location */
    }
  }
  throw new Error("The storefront page shell is missing.");
}

export async function loadPageShell(origin: string, root: string) {
  try {
    const response = await fetch(`${origin}/index.html`);
    if (response.ok) return await response.text();
  } catch {
    /* fall back to the files on disk */
  }
  return readIndexHtml(root, true);
}
