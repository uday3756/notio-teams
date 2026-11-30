import { z } from "zod";

/**
 * Shared contract between the storefront renderer, the Publish API and (later)
 * NotioX Front Desk. Front Desk sends a `SiteConfig` as the draft body and calls
 * publish to snapshot it. Keep this file dependency-free beyond zod.
 */

export const ownerSlugSchema = z
  .string()
  .min(2)
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes");

export const ctaSchema = z.object({
  label: z.string().min(1),
  href: z.string().min(1),
});

export const offeringKindSchema = z.enum(["1v1", "class", "tutoring", "product"]);

export const offeringSchema = z.object({
  id: z.string().min(1),
  kind: offeringKindSchema,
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

export const sectionsSchema = z.object({
  hero: z.object({
    eyebrow: z.string().default(""),
    headline: z.string().min(1),
    subheadline: z.string().default(""),
    primaryCta: ctaSchema,
    secondaryCta: ctaSchema.optional(),
    highlights: z.array(z.string()).default([]),
    imageUrl: z.string().optional(),
    imageAlt: z.string().optional(),
  }),
  about: z.object({
    heading: z.string().min(1),
    body: z.array(z.string()).default([]),
    bullets: z.array(z.string()).default([]),
    imageUrl: z.string().optional(),
    imageAlt: z.string().optional(),
    signature: z.string().optional(),
  }),
  offerings: z.object({
    heading: z.string().min(1),
    subheading: z.string().default(""),
    emptyNote: z.string().default("Bookings open soon."),
    showKinds: z.array(offeringKindSchema).default([]),
  }),
  cta: z.object({
    heading: z.string().min(1),
    body: z.string().default(""),
    primaryCta: ctaSchema,
    secondaryCta: ctaSchema.optional(),
    note: z.string().default(""),
  }),
  footer: z.object({
    note: z.string().default(""),
    links: z.array(ctaSchema).default([]),
    showContact: z.boolean().default(true),
  }),
});

export const sectionKeySchema = z.enum([
  "hero",
  "about",
  "offerings",
  "cta",
  "footer",
]);

export const siteConfigSchema = z.object({
  version: z.literal(1),
  ownerSlug: ownerSlugSchema,
  business: businessSchema,
  theme: z.object({
    id: z.string().min(1),
    overrides: themeOverridesSchema.partial().optional(),
  }),
  layout: z.array(sectionKeySchema).default(["hero", "about", "offerings", "cta", "footer"]),
  sections: sectionsSchema,
  offerings: z.array(offeringSchema).default([]),
  seo: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
    })
    .optional(),
});

export const publishedSnapshotSchema = z.object({
  version: z.literal(1),
  ownerSlug: ownerSlugSchema,
  publishedAt: z.string(),
  publishedBy: z.string().default("front-desk"),
  config: siteConfigSchema,
});

export type Cta = z.infer<typeof ctaSchema>;
export type OfferingKind = z.infer<typeof offeringKindSchema>;
export type Offering = z.infer<typeof offeringSchema>;
export type ThemeTokens = z.infer<typeof themeTokensSchema>;
export type ThemeOverrides = z.infer<typeof themeOverridesSchema>;
export type SectionKey = z.infer<typeof sectionKeySchema>;
export type SiteSections = z.infer<typeof sectionsSchema>;
export type SiteConfig = z.infer<typeof siteConfigSchema>;
export type PublishedSnapshot = z.infer<typeof publishedSnapshotSchema>;

export const sectionKeys: SectionKey[] = [
  "hero",
  "about",
  "offerings",
  "cta",
  "footer",
];

export function formatPrice(offering: Offering): string {
  const amount = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: offering.price.currency,
    maximumFractionDigits: offering.price.amount % 1 === 0 ? 0 : 2,
  }).format(offering.price.amount);
  return `${amount} / ${offering.price.unit}`;
}
