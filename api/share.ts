import type { VercelRequest, VercelResponse } from "@vercel/node";
import { injectShareTags, loadPageShell, publishedSite, shareTags } from "../server/share-page.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const slug = String(req.query.slug ?? "");
  const page = typeof req.query.page === "string" && req.query.page !== "offerings" ? req.query.page : undefined;
  const proto = String(req.headers["x-forwarded-proto"] || "https");
  const host = String(req.headers.host || "");
  const origin = `${proto}://${host}`;
  const path = page ? `/s/${slug}/${page}` : `/s/${slug}`;
  const pageUrl = `${origin}${path}`;

  try {
    const html = await loadPageShell(origin, process.cwd());
    const site = slug ? await publishedSite(slug) : null;
    const body = site ? injectShareTags(html, shareTags(site, page, origin, pageUrl)) : html;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    res.status(200).send(body);
  } catch (error) {
    res.status(500).send(error instanceof Error ? error.message : "Could not open this site.");
  }
}
