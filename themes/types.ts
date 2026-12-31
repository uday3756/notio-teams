import type { ComponentType } from "react";
import type {
  LinkTarget,
  Page,
  Section,
  SectionType,
  SiteConfig,
  ThemeTokens,
} from "../shared/schema";

export type { ThemeTokens } from "../shared/schema";

/** `builder` is the sandbox while Front Desk's builder drives it. */
export type RenderMode = "published" | "sandbox" | "builder";

/** Base path for the site being rendered, e.g. `/s/raju-patel`. */
export interface SiteContext {
  site: SiteConfig;
  page: Page;
  /** Site root without a trailing slash, e.g. `/s/raju-patel`. */
  basePath: string;
  /** Path of the page being rendered, without a trailing slash. */
  pagePath: string;
  /** Href builder shared by every section so internal links stay consistent. */
  href: (target: LinkTarget | undefined) => string;
  /** Offering lookup for `kind: "offering"` targets and offerings sections. */
  offeringById: (id: string) => SiteConfig["offerings"][number] | undefined;
  /** Detail page for one offering, e.g. `/s/raju-patel/offerings/<id>`. */
  offeringHref: (id: string) => string;
  /** Stub checkout: the contact section, carrying offering, plan and intent. */
  bookingHref: (offeringId: string, planId?: string) => string;
}

export interface OfferingDetailProps {
  site: SiteConfig;
  offering: SiteConfig["offerings"][number];
  tokens: ThemeTokens;
  mode: RenderMode;
  context: SiteContext;
}

export interface SectionProps {
  site: SiteConfig;
  page: Page;
  section: Section;
  tokens: ThemeTokens;
  mode: RenderMode;
  context: SiteContext;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  description: string;
  /** Default tokens: owners override individual values through `site.theme.overrides`. */
  tokens: ThemeTokens;
  /** Section components by type. Every theme must cover all `SectionType`s. */
  sections: Record<SectionType, ComponentType<SectionProps>>;
  /** Offering detail page; themes that omit it use the default theme's. */
  offeringDetail?: ComponentType<OfferingDetailProps>;
}

export function resolveTokens(
  base: ThemeTokens,
  overrides: SiteConfig["theme"]["overrides"],
): ThemeTokens {
  if (!overrides) return base;
  return {
    colors: { ...base.colors, ...(overrides.colors ?? {}) },
    fonts: { ...base.fonts, ...(overrides.fonts ?? {}) },
    radius: overrides.radius ?? base.radius,
  };
}

/** CSS custom properties consumed by every section via Tailwind arbitrary values. */
export function themeCssVars(tokens: ThemeTokens): React.CSSProperties {
  return {
    "--c-bg": tokens.colors.background,
    "--c-surface": tokens.colors.surface,
    "--c-text": tokens.colors.text,
    "--c-muted": tokens.colors.muted,
    "--c-primary": tokens.colors.primary,
    "--c-primary-text": tokens.colors.primaryText,
    "--c-accent": tokens.colors.accent,
    "--c-border": tokens.colors.border,
    "--f-heading": tokens.fonts.heading,
    "--f-body": tokens.fonts.body,
    "--r-card": tokens.radius,
  } as React.CSSProperties;
}
