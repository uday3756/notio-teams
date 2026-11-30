import type { ComponentType } from "react";
import type { SectionKey, SiteConfig, ThemeTokens } from "../shared/schema";

export type RenderMode = "published" | "sandbox";

export interface SectionProps {
  site: SiteConfig;
  tokens: ThemeTokens;
  mode: RenderMode;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  description: string;
  /** Default tokens: owners override individual values through `site.theme.overrides`. */
  tokens: ThemeTokens;
  /** Default section order when a site does not specify `layout`. */
  layout: SectionKey[];
  sections: Record<SectionKey, ComponentType<SectionProps>>;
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
