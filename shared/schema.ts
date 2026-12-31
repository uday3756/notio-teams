import { z } from "zod";

/**
 * Shared contract between the storefront renderer, the Publish API and NotioX
 * Front Desk. Front Desk sends a `SiteConfig` as the draft body and calls publish
 * to snapshot it. Keep this file dependency-free beyond zod.
 *
 * v2 = multi-page. A site is `pages[]`, each holding an ordered `sections[]`; the
 * offerings list stays the single source of truth and sections only reference ids.
 * v1 documents (single page, `layout` + `sections` record) are migrated on read by
 * `migrateSiteConfig`, so no stored JSON has to be rewritten by hand.
 */

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const ownerSlugSchema = z
  .string()
  .min(2)
  .max(64)
  .regex(slugPattern, "Use lowercase letters, numbers and dashes");

export const pageSlugSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(slugPattern, "Use lowercase letters, numbers and dashes");

export const ctaSchema = z.object({
  label: z.string().min(1),
  href: z.string().min(1),
});

export const offeringKindSchema = z.enum(["1v1", "class", "tutoring", "product"]);

export const offeringImageSchema = z.object({
  url: z.string().min(1),
  alt: z.string().default(""),
});

/** A priced plan the owner created in Front Desk; the visitor picks one on the detail page. */
export const offeringPlanSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  amount: z.number().nonnegative(),
  currency: z.string().length(3),
  note: z.string().default(""),
});

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const offeringSchema = z.object({
  id: z.string().min(1),
  kind: offeringKindSchema,
  /** Optional grouping key for the `category` section; falls back to `kind`. */
  category: z.string().optional(),
  title: z.string().min(1),
  summary: z.string().min(1),
  detail: z.string().optional(),
  price: z.object({
    amount: z.number().nonnegative(),
    currency: z.string().length(3),
    unit: z.enum(["session", "class", "package", "item", "hour"]),
  }),
  durationMinutes: z.number().int().positive().optional(),
  format: z.string().optional(),
  bullets: z.array(z.string()).default([]),
  badge: z.string().optional(),
  featured: z.boolean().default(false),
  action: z.enum(["book", "inquire"]).default("book"),
  /** First image is the card image; the rest fill the detail-page gallery. */
  images: z.array(offeringImageSchema).max(12).default([]),
  code: z.string().optional(),
  place: z.string().optional(),
  startsOn: isoDate.optional(),
  endsOn: isoDate.optional(),
  /** `monthly` = recurring every month; `fixed` = runs for a set term (see dates). */
  term: z.enum(["monthly", "fixed"]).optional(),
  plans: z.array(offeringPlanSchema).max(24).default([]),
});

export const colorsSchema = z.object({
  background: z.string(),
  surface: z.string(),
  text: z.string(),
  muted: z.string(),
  primary: z.string(),
  primaryText: z.string(),
  accent: z.string(),
  border: z.string(),
});

export const fontsSchema = z.object({
  heading: z.string(),
  body: z.string(),
});

export const themeTokensSchema = z.object({
  colors: colorsSchema,
  fonts: fontsSchema,
  radius: z.string(),
});

export const themeOverridesSchema = z.object({
  colors: colorsSchema.partial(),
  fonts: fontsSchema.partial(),
  radius: z.string(),
});

export const businessSchema = z.object({
  name: z.string().min(1),
  tagline: z.string().default(""),
  logoText: z.string().default(""),
  logoUrl: z.string().optional(),
  location: z.string().default(""),
  contactEmail: z.string().default(""),
  contactPhone: z.string().default(""),
  timezone: z.string().default(""),
});

export const seoSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  /** Image shown when the site link is shared. Falls back to the logo. */
  imageUrl: z.string().optional(),
});

/* -------------------------------------------------------------------------- */
/* Section building blocks                                                    */
/* -------------------------------------------------------------------------- */

export const sizeSchema = z.enum(["xs", "sm", "md", "lg", "xl", "2xl"]);

export const mediaSchema = z.object({
  type: z.enum(["image", "video"]).default("image"),
  url: z.string().min(1),
  alt: z.string().default(""),
  /** Still frame shown before a video plays. */
  posterUrl: z.string().optional(),
});

export const typographySchema = z.object({
  family: z.string().optional(),
  headingSize: sizeSchema.optional(),
  bodySize: sizeSchema.optional(),
  align: z.enum(["left", "center"]).optional(),
  /** Section text colour; falls back to the theme tokens when absent. */
  textColor: z.string().optional(),
  /** Section background wash; fills the section behind its content. */
  backgroundColor: z.string().optional(),
});

/**
 * One shape for every button on the site. The renderer resolves the href, so the
 * builder never has to know the public URL structure.
 */
export const linkTargetSchema = z
  .object({
    label: z.string().min(1),
    kind: z.enum(["offering", "page", "url", "contact"]).default("url"),
    offeringId: z.string().optional(),
    pageSlug: z.string().optional(),
    href: z.string().optional(),
    hash: z.string().optional(),
    newTab: z.boolean().default(false),
  })
  .superRefine((link, ctx) => {
    const require = (field: "offeringId" | "pageSlug" | "href", message: string) => {
      if (!link[field]) ctx.addIssue({ code: "custom", path: [field], message });
    };
    if (link.kind === "offering") require("offeringId", "A button linking to an offering needs offeringId");
    if (link.kind === "page") require("pageSlug", "A button linking to a page needs pageSlug");
    if (link.kind === "url") require("href", "A button linking to a URL needs href");
  });

/** Footer links also accept the terse `{label, href}` v1 shape. */
const footerLinkSchema = z.union([
  linkTargetSchema,
  ctaSchema.transform((cta) => ({ label: cta.label, kind: "url" as const, href: cta.href, newTab: false })),
]);

const sectionBase = {
  /** Stable within the page: the React key, and what the builder targets. */
  id: z.string().min(1),
  /** What the owner calls it in the builder. Never shown to visitors. */
  label: z.string().optional(),
  /** One optional image or video for the section itself. */
  media: mediaSchema.optional(),
  typography: typographySchema.optional(),
  /** Kept in the draft, skipped at render — free undo for the builder. */
  hidden: z.boolean().default(false),
};

export const heroSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("hero"),
  eyebrow: z.string().default(""),
  title: z.string().min(1),
  subtitle: z.string().default(""),
  overlay: z.enum(["none", "light", "dark", "primary"]).optional(),
  height: z.enum(["sm", "md", "lg", "full"]).default("lg"),
  align: z.enum(["left", "center"]).default("left"),
  primaryButton: linkTargetSchema.optional(),
  secondaryButton: linkTargetSchema.optional(),
  highlights: z.array(z.string()).default([]),
});

export const offeringsSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("offerings"),
  heading: z.string().default(""),
  subheading: z.string().default(""),
  selection: z
    .object({
      mode: z.enum(["all", "selected"]).default("all"),
      ids: z.array(z.string()).default([]),
    })
    .default({ mode: "all", ids: [] }),
  layout: z.enum(["grid", "list"]).default("grid"),
  /** Desktop column count. */
  columns: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(3),
  /** Tablet and mobile are fixed at one column; kept as fields so the builder can show them. */
  tabletColumns: z.literal(1).default(1),
  mobileColumns: z.literal(1).default(1),
  showPrice: z.boolean().default(true),
  emptyNote: z.string().default("Bookings open soon."),
});

export const categorySectionSchema = z.object({
  ...sectionBase,
  type: z.literal("category"),
  heading: z.string().default(""),
  subheading: z.string().default(""),
  categories: z.array(z.string()).default([]),
  columns: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(3),
  showPrice: z.boolean().default(true),
  emptyNote: z.string().default("Bookings open soon."),
});

export const timelineItemSchema = z.object({
  id: z.string().min(1),
  date: z.string().default(""),
  title: z.string().min(1),
  description: z.string().default(""),
  media: mediaSchema.optional(),
});

export const timelineSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("timeline"),
  heading: z.string().default(""),
  subheading: z.string().default(""),
  variant: z.enum(["steps", "sessions"]).default("steps"),
  items: z.array(timelineItemSchema).min(1),
});

export const ctaSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("cta"),
  heading: z.string().min(1),
  body: z.string().default(""),
  primaryButton: linkTargetSchema.optional(),
  secondaryButton: linkTargetSchema.optional(),
  note: z.string().default(""),
  layout: z.enum(["banner", "boxed"]).default("banner"),
});

export const columnBlockSchema = z.object({
  id: z.string().min(1),
  media: mediaSchema.optional(),
  heading: z.string().default(""),
  body: z.string().default(""),
  bullets: z.array(z.string()).default([]),
  button: linkTargetSchema.optional(),
});

export const columnsSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("columns"),
  heading: z.string().default(""),
  subheading: z.string().default(""),
  /** The number of entries is the column count. */
  columns: z.array(columnBlockSchema).min(1).max(3),
  gap: z.enum(["sm", "md", "lg"]).default("md"),
});

export const imageTextSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("imageText"),
  heading: z.string().min(1),
  body: z.string().default(""),
  bullets: z.array(z.string()).default([]),
  imagePosition: z.enum(["left", "right"]).default("left"),
  signature: z.string().default(""),
  primaryButton: linkTargetSchema.optional(),
});

export const contactDetailsSchema = z.object({
  email: z.string().default(""),
  phone: z.string().default(""),
  address: z.string().default(""),
  hours: z.array(z.string()).default([]),
});

export const contactFormSchema = z.object({
  enabled: z.boolean().default(true),
  fields: z.array(z.enum(["name", "email", "message"])).default(["name", "email", "message"]),
  submitLabel: z.string().default("Send message"),
  successMessage: z.string().default("Thanks — we will reply by email."),
  submit: z
    .object({
      kind: z.enum(["mailto", "endpoint"]).default("mailto"),
      endpoint: z.string().optional(),
    })
    .default({ kind: "mailto" }),
});

export const contactSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("contact"),
  heading: z.string().default(""),
  description: z.string().default(""),
  details: contactDetailsSchema.default({ email: "", phone: "", address: "", hours: [] }),
  form: contactFormSchema.default({
    enabled: true,
    fields: ["name", "email", "message"],
    submitLabel: "Send message",
    successMessage: "Thanks — we will reply by email.",
    submit: { kind: "mailto" },
  }),
  primaryButton: linkTargetSchema.optional(),
});

/**
 * Image (or video) plus a pasted snippet. `code` is stored and rendered as text —
 * never as HTML, a script, an iframe, or an embed. Empty `code` is valid so the
 * heading and media can still show while the owner is filling the section in.
 */
export const imageCodeSectionSchema = z.object({
  ...sectionBase,
  type: z.literal("imageCode"),
  heading: z.string().optional(),
  code: z.string().default(""),
  copyLabel: z.string().optional(),
});

export const sectionSchema = z.discriminatedUnion("type", [
  heroSectionSchema,
  offeringsSectionSchema,
  categorySectionSchema,
  timelineSectionSchema,
  ctaSectionSchema,
  columnsSectionSchema,
  imageTextSectionSchema,
  contactSectionSchema,
  imageCodeSectionSchema,
]);

export const sectionTypeSchema = z.enum([
  "hero",
  "offerings",
  "category",
  "timeline",
  "cta",
  "columns",
  "imageText",
  "contact",
  "imageCode",
]);

/* -------------------------------------------------------------------------- */
/* Pages, footer, pop-up                                                      */
/* -------------------------------------------------------------------------- */

export const pageSchema = z.object({
  slug: pageSlugSchema,
  title: z.string().min(1),
  order: z.number().int().nonnegative().default(0),
  isHome: z.boolean().default(false),
  showInNav: z.boolean().default(true),
  seo: seoSchema.optional(),
  sections: z.array(sectionSchema).default([]),
});

export const footerSchema = z.object({
  note: z.string().default(""),
  links: z.array(footerLinkSchema).default([]),
  showContact: z.boolean().default(true),
});

export const popupSchema = z.object({
  enabled: z.boolean().default(false),
  title: z.string().default(""),
  description: z.string().default(""),
  media: mediaSchema.optional(),
  button: linkTargetSchema.optional(),
  trigger: z.enum(["load", "delay"]).default("delay"),
  delaySeconds: z.number().min(0).max(120).default(5),
  frequency: z.enum(["once-per-visitor", "every-visit"]).default("once-per-visitor"),
  dismissible: z.boolean().default(true),
});

/* -------------------------------------------------------------------------- */
/* Site config (v2)                                                           */
/* -------------------------------------------------------------------------- */

export const siteConfigSchema = z
  .object({
    version: z.literal(2),
    ownerSlug: ownerSlugSchema,
    business: businessSchema,
    theme: z.object({
      id: z.string().min(1),
      overrides: themeOverridesSchema.partial().optional(),
    }),
    pages: z.array(pageSchema).min(1),
    offerings: z.array(offeringSchema).default([]),
    footer: footerSchema.optional(),
    popup: popupSchema.optional(),
    /** Square icon for the browser tab; falls back to the logo, then the wordmark. */
    faviconUrl: z.string().optional(),
    seo: seoSchema.optional(),
    /** Set in Front Desk. A bad ID is dropped rather than taking the whole site offline. */
    analytics: z
      .object({ googleMeasurementId: z.string().regex(/^G-[A-Z0-9]{4,20}$/) })
      .optional()
      .catch(undefined),
  })
  .superRefine((site, ctx) => {
    const slugs = new Set<string>();
    let homeCount = 0;

    site.pages.forEach((page, pageIndex) => {
      if (slugs.has(page.slug)) {
        ctx.addIssue({
          code: "custom",
          path: ["pages", pageIndex, "slug"],
          message: `Duplicate page slug "${page.slug}"`,
        });
      }
      slugs.add(page.slug);
      if (page.isHome) homeCount += 1;

      const ids = new Set<string>();
      page.sections.forEach((section, sectionIndex) => {
        if (ids.has(section.id)) {
          ctx.addIssue({
            code: "custom",
            path: ["pages", pageIndex, "sections", sectionIndex, "id"],
            message: `Duplicate section id "${section.id}" on page "${page.slug}"`,
          });
        }
        ids.add(section.id);
      });
    });

    if (homeCount > 1) {
      ctx.addIssue({ code: "custom", path: ["pages"], message: "Only one page can be the home page" });
    }
  });

export const publishedSnapshotSchema = z.object({
  version: z.literal(2),
  ownerSlug: ownerSlugSchema,
  publishedAt: z.string(),
  publishedBy: z.string().default("front-desk"),
  config: siteConfigSchema,
});

/* -------------------------------------------------------------------------- */
/* v1 → v2 migration (read path only; never rewrites stored JSON by itself)    */
/* -------------------------------------------------------------------------- */

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function migrateMedia(
  url: unknown,
  alt: unknown,
): { type: "image"; url: string; alt: string } | undefined {
  if (typeof url !== "string" || url.length === 0) return undefined;
  return { type: "image", url, alt: text(alt) };
}

/** v1 buttons were `{label, href}`; keep the href verbatim as an external-style target. */
function migrateButton(value: unknown) {
  if (!isRecord(value) || typeof value.label !== "string") return undefined;
  return {
    label: value.label,
    kind: "url" as const,
    href: typeof value.href === "string" && value.href ? value.href : "#",
    newTab: false,
  };
}

function migrateHero(hero: UnknownRecord, id: string): UnknownRecord {
  const media = migrateMedia(hero.imageUrl, hero.imageAlt);
  const primaryButton = migrateButton(hero.primaryCta);
  const secondaryButton = migrateButton(hero.secondaryCta);
  return {
    id,
    type: "hero",
    eyebrow: text(hero.eyebrow),
    title: text(hero.headline) || "Welcome",
    subtitle: text(hero.subheadline),
    ...(media ? { media } : {}),
    ...(primaryButton ? { primaryButton } : {}),
    ...(secondaryButton ? { secondaryButton } : {}),
    highlights: strings(hero.highlights),
    height: "lg",
    align: "left",
    hidden: false,
  };
}

function migrateAbout(about: UnknownRecord, id: string): UnknownRecord {
  const media = migrateMedia(about.imageUrl, about.imageAlt);
  return {
    id,
    type: "imageText",
    heading: text(about.heading) || "About",
    body: strings(about.body).join("\n\n"),
    bullets: strings(about.bullets),
    ...(media ? { media } : {}),
    imagePosition: "left",
    signature: text(about.signature),
    hidden: false,
  };
}

function migrateOfferings(
  section: UnknownRecord,
  offerings: unknown[],
  id: string,
): UnknownRecord {
  const showKinds = strings(section.showKinds);
  const selected = showKinds.length
    ? offerings
        .filter((offering) => isRecord(offering) && showKinds.includes(text(offering.kind)))
        .map((offering) => text((offering as UnknownRecord).id))
        .filter(Boolean)
    : [];
  const mode = selected.length > 0 ? "selected" : "all";

  return {
    id,
    type: "offerings",
    heading: text(section.heading),
    subheading: text(section.subheading),
    selection: { mode, ids: mode === "selected" ? selected : [] },
    layout: "grid",
    columns: 3,
    showPrice: true,
    emptyNote: text(section.emptyNote) || "Bookings open soon.",
    hidden: false,
  };
}

function migrateCtaSection(section: UnknownRecord, id: string): UnknownRecord {
  const primaryButton = migrateButton(section.primaryCta);
  const secondaryButton = migrateButton(section.secondaryCta);
  return {
    id,
    type: "cta",
    heading: text(section.heading) || "Get in touch",
    body: text(section.body),
    ...(primaryButton ? { primaryButton } : {}),
    ...(secondaryButton ? { secondaryButton } : {}),
    note: text(section.note),
    layout: "boxed",
    hidden: false,
  };
}

function migrateFooter(value: unknown): UnknownRecord {
  const footer = isRecord(value) ? value : {};
  const links = Array.isArray(footer.links)
    ? footer.links.map(migrateButton).filter((link): link is NonNullable<typeof link> => Boolean(link))
    : [];
  return {
    note: text(footer.note),
    links,
    showContact: typeof footer.showContact === "boolean" ? footer.showContact : true,
  };
}

function migrateV1(raw: UnknownRecord): UnknownRecord {
  const sectionsIn = isRecord(raw.sections) ? raw.sections : {};
  const offerings = Array.isArray(raw.offerings) ? raw.offerings : [];

  const layout = strings(raw.layout);
  const order = layout.length > 0 ? layout : ["hero", "about", "offerings", "cta", "footer"];
  // v1 always wrote all five keys; appending anything the layout forgot means no
  // content is silently dropped by the migration.
  for (const key of ["hero", "about", "offerings", "cta", "footer"]) {
    if (!order.includes(key) && isRecord(sectionsIn[key])) order.push(key);
  }

  const counters = new Map<string, number>();
  const idFor = (type: string) => {
    const count = (counters.get(type) ?? 0) + 1;
    counters.set(type, count);
    return count === 1 ? type : `${type}-${count}`;
  };

  const pageSections: UnknownRecord[] = [];
  let footer: UnknownRecord | undefined;
  const handled = new Set<string>();

  for (const key of order) {
    if (handled.has(key)) continue;
    handled.add(key);
    const value = sectionsIn[key];
    if (!isRecord(value)) continue;

    switch (key) {
      case "hero":
        pageSections.push(migrateHero(value, idFor("hero")));
        break;
      case "about":
        pageSections.push(migrateAbout(value, idFor("about")));
        break;
      case "offerings":
        pageSections.push(migrateOfferings(value, offerings, idFor("offerings")));
        break;
      case "cta":
        pageSections.push(migrateCtaSection(value, idFor("cta")));
        break;
      case "footer":
        footer = migrateFooter(value);
        break;
      default:
        break;
    }
  }

  const business = isRecord(raw.business)
    ? raw.business
    : { name: text(raw.ownerSlug) || "Untitled site" };
  const theme = isRecord(raw.theme) ? raw.theme : { id: "default" };

  return {
    version: 2,
    ownerSlug: raw.ownerSlug,
    business,
    theme,
    pages: [
      {
        slug: "home",
        title: "Home",
        order: 0,
        isHome: true,
        showInNav: true,
        sections: pageSections,
      },
    ],
    offerings,
    ...(footer ? { footer } : {}),
    ...(isRecord(raw.seo) ? { seo: raw.seo } : {}),
    ...(isRecord(raw.analytics) ? { analytics: raw.analytics } : {}),
  };
}

/**
 * Accepts v1 or v2 and returns something v2-shaped. v2 documents pass straight
 * through (same reference), so this is cheap on the hot render path.
 */
export function migrateSiteConfig(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  if (Array.isArray(raw.pages)) return raw;
  if (!isRecord(raw.sections)) return raw;
  if (raw.version !== undefined && raw.version !== 1) return raw;
  return migrateV1(raw);
}

/** Same migration, one level up: the published snapshot wraps a SiteConfig. */
export function migrateSnapshot(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const config = migrateSiteConfig(raw.config);
  if (config === raw.config) return raw;
  return { ...raw, version: 2, config };
}

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type Cta = z.infer<typeof ctaSchema>;
export type OfferingKind = z.infer<typeof offeringKindSchema>;
export type Offering = z.infer<typeof offeringSchema>;
export type OfferingPlan = z.infer<typeof offeringPlanSchema>;
export type OfferingImage = z.infer<typeof offeringImageSchema>;
export type ThemeTokens = z.infer<typeof themeTokensSchema>;
export type ThemeOverrides = z.infer<typeof themeOverridesSchema>;
export type Business = z.infer<typeof businessSchema>;
export type Seo = z.infer<typeof seoSchema>;

export type Media = z.infer<typeof mediaSchema>;
export type Typography = z.infer<typeof typographySchema>;
export type Size = z.infer<typeof sizeSchema>;
export type LinkTarget = z.infer<typeof linkTargetSchema>;

export type HeroSection = z.infer<typeof heroSectionSchema>;
export type OfferingsSection = z.infer<typeof offeringsSectionSchema>;
export type CategorySection = z.infer<typeof categorySectionSchema>;
export type TimelineSection = z.infer<typeof timelineSectionSchema>;
export type TimelineItem = z.infer<typeof timelineItemSchema>;
export type CtaSectionData = z.infer<typeof ctaSectionSchema>;
export type ColumnBlock = z.infer<typeof columnBlockSchema>;
export type ColumnsSection = z.infer<typeof columnsSectionSchema>;
export type ImageTextSection = z.infer<typeof imageTextSectionSchema>;
export type ContactSectionData = z.infer<typeof contactSectionSchema>;
export type ImageCodeSection = z.infer<typeof imageCodeSectionSchema>;

export type Section = z.infer<typeof sectionSchema>;
export type SectionType = z.infer<typeof sectionTypeSchema>;
export type SectionOf<K extends SectionType> = Extract<Section, { type: K }>;

export type Page = z.infer<typeof pageSchema>;
export type Footer = z.infer<typeof footerSchema>;
export type Popup = z.infer<typeof popupSchema>;

export type SiteConfig = z.infer<typeof siteConfigSchema>;
export type PublishedSnapshot = z.infer<typeof publishedSnapshotSchema>;

export const sectionTypes: SectionType[] = [
  "hero",
  "offerings",
  "category",
  "timeline",
  "cta",
  "columns",
  "imageText",
  "contact",
  "imageCode",
];

/** Home is flagged, not named — a site can call its home page anything. */
export function resolveHomePage(site: SiteConfig): Page {
  const flagged = site.pages.find((page) => page.isHome);
  if (flagged) return flagged;
  return [...site.pages].sort((a, b) => a.order - b.order)[0] ?? site.pages[0];
}

export function orderedPages(site: SiteConfig): Page[] {
  return [...site.pages].sort((a, b) => a.order - b.order);
}

export function findPage(site: SiteConfig, pageSlug: string | undefined): Page | undefined {
  return pageSlug ? site.pages.find((page) => page.slug === pageSlug) : resolveHomePage(site);
}

export function navPages(site: SiteConfig): Page[] {
  return orderedPages(site).filter((page) => page.showInNav);
}

export function formatPrice(offering: Offering): string {
  const amount = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: offering.price.currency,
    maximumFractionDigits: offering.price.amount % 1 === 0 ? 0 : 2,
  }).format(offering.price.amount);
  return `${amount} / ${offering.price.unit}`;
}

export function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatPlanPrice(plan: OfferingPlan, term: Offering["term"]): string {
  const amount = formatMoney(plan.amount, plan.currency);
  return term === "monthly" ? `${amount} / month` : amount;
}

/**
 * Card / summary price. Plans win when the offering has them (lowest first);
 * a zero storefront price means the owner never set one, so nothing is invented.
 */
export function offeringPriceLabel(offering: Offering): string {
  if (offering.plans.length > 0) {
    const cheapest = offering.plans.reduce((low, plan) => (plan.amount < low.amount ? plan : low));
    const price = formatPlanPrice(cheapest, offering.term);
    return offering.plans.length > 1 ? `From ${price}` : price;
  }
  if (!offering.price.amount) return "Price on request";
  return formatPrice(offering);
}

export const offeringTermLabels: Record<NonNullable<Offering["term"]>, string> = {
  monthly: "Monthly recurring",
  fixed: "Fixed term",
};

function formatIsoDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function offeringDateLabel(offering: Offering): string | null {
  const { startsOn, endsOn } = offering;
  if (startsOn && endsOn) return `${formatIsoDate(startsOn)} – ${formatIsoDate(endsOn)}`;
  if (startsOn) return `Starts ${formatIsoDate(startsOn)}`;
  if (endsOn) return `Until ${formatIsoDate(endsOn)}`;
  return null;
}

export const offeringKindLabels: Record<OfferingKind, string> = {
  "1v1": "1:1 session",
  class: "Group class",
  tutoring: "Tutoring",
  product: "Product",
};

/** Category grouping key: explicit `category`, else the humanised kind. */
export function offeringCategory(offering: Offering): string {
  const category = offering.category?.trim();
  return category && category.length > 0 ? category : offeringKindLabels[offering.kind];
}
