import {
  migrateSiteConfig,
  migrateSnapshot,
  publishedSnapshotSchema,
  siteConfigSchema,
  type PublishedSnapshot,
} from "../shared/schema.js";
import { getStore } from "./store.js";

/**
 * Transport-agnostic handlers. `api/*.ts` (Vercel) and the Vite dev plugin both
 * call these, so local and deployed behaviour cannot drift.
 *
 * Every read runs `migrateSiteConfig` first, so a stored v1 (single-page) document
 * renders and publishes exactly as before. Writes store whatever version came in
 * after validation; a v1 body becomes v2 on its next `PUT draft`, which is the
 * only place data is ever upgraded.
 */

export interface ApiResult {
  status: number;
  body: unknown;
}

const ok = (body: unknown, status = 200): ApiResult => ({ status, body });
const fail = (status: number, error: string, detail?: unknown): ApiResult => ({
  status,
  body: { error, ...(detail === undefined ? {} : { detail }) },
});

export async function listSites(): Promise<ApiResult> {
  const store = getStore();
  const owners = await store.listOwners();

  const sites = await Promise.all(
    owners.map(async (ownerSlug) => {
      const [draft, published] = await Promise.all([
        store.read(ownerSlug, "draft"),
        store.read(ownerSlug, "published"),
      ]);
      const draftConfig = siteConfigSchema.safeParse(migrateSiteConfig(draft));
      const publishedSnap = publishedSnapshotSchema.safeParse(migrateSnapshot(published));

      return {
        ownerSlug,
        businessName: draftConfig.success ? draftConfig.data.business.name : ownerSlug,
        themeId: draftConfig.success ? draftConfig.data.theme.id : null,
        pageCount: draftConfig.success ? draftConfig.data.pages.length : 0,
        hasDraft: draftConfig.success,
        hasPublished: publishedSnap.success,
        publishedAt: publishedSnap.success ? publishedSnap.data.publishedAt : null,
      };
    }),
  );

  return ok({ store: store.kind, sites });
}

export async function getDraft(ownerSlug: string): Promise<ApiResult> {
  const raw = await getStore().read(ownerSlug, "draft");
  if (!raw) return fail(404, `No draft for "${ownerSlug}"`);

  const parsed = siteConfigSchema.safeParse(migrateSiteConfig(raw));
  if (!parsed.success) {
    return fail(500, `Draft for "${ownerSlug}" does not match the site schema`, parsed.error.issues);
  }
  return ok(parsed.data);
}

export async function putDraft(ownerSlug: string, body: unknown): Promise<ApiResult> {
  const parsed = siteConfigSchema.safeParse(migrateSiteConfig(body));
  if (!parsed.success) {
    return fail(400, "Invalid site config", parsed.error.issues);
  }
  if (parsed.data.ownerSlug !== ownerSlug) {
    return fail(400, `Body ownerSlug "${parsed.data.ownerSlug}" does not match URL "${ownerSlug}"`);
  }

  await getStore().write(ownerSlug, "draft", parsed.data, `chore(storefront): update draft for ${ownerSlug}`);
  return ok({ ok: true, ownerSlug, savedAt: new Date().toISOString() });
}

export async function getPublished(ownerSlug: string): Promise<ApiResult> {
  const raw = await getStore().read(ownerSlug, "published");
  if (!raw) return fail(404, `"${ownerSlug}" has not been published yet`);

  const parsed = publishedSnapshotSchema.safeParse(migrateSnapshot(raw));
  if (!parsed.success) {
    return fail(500, `Published snapshot for "${ownerSlug}" is invalid`, parsed.error.issues);
  }
  return ok(parsed.data);
}

/**
 * Publish = copy the draft into a published snapshot. The public site reads only
 * the snapshot, so later draft edits never leak until the owner publishes again.
 */
export async function publish(
  ownerSlug: string,
  options: { publishedBy?: string } = {},
): Promise<ApiResult> {
  const store = getStore();

  const draftRaw = await store.read(ownerSlug, "draft");
  if (!draftRaw) return fail(404, `No draft to publish for "${ownerSlug}"`);

  const draft = siteConfigSchema.safeParse(migrateSiteConfig(draftRaw));
  if (!draft.success) {
    return fail(400, "Draft is invalid, fix it before publishing", draft.error.issues);
  }

  const snapshot: PublishedSnapshot = {
    version: 2,
    ownerSlug,
    publishedAt: new Date().toISOString(),
    publishedBy: options.publishedBy ?? "front-desk",
    config: draft.data,
  };

  await store.write(
    ownerSlug,
    "published",
    snapshot,
    `feat(storefront): publish ${ownerSlug} (${snapshot.publishedAt})`,
  );

  const home = draft.data.pages.find((page) => page.isHome) ?? draft.data.pages[0];

  return ok({
    ok: true,
    ownerSlug,
    publishedAt: snapshot.publishedAt,
    publicPath: `/s/${ownerSlug}`,
    homePageSlug: home?.slug ?? "home",
    pageCount: draft.data.pages.length,
  });
}

export function themeManifest() {
  return ok({
    themes: [
      { id: "default", name: "Default — warm studio", description: "Editorial serif on warm paper." },
      { id: "clinic", name: "Clinic — calm blue", description: "Sans-serif, list-forward offerings." },
    ],
  });
}
