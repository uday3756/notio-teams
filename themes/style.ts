import type { CSSProperties } from "react";
import type { Section, Size, Typography } from "@shared/schema";
import type { ThemeTokens } from "@shared/schema";

/** Heading scale per `Size`, in rem. `md` is the un-styled default. */
export const headingSizes: Record<Size, string> = {
  xs: "1.125rem",
  sm: "1.25rem",
  md: "1.75rem",
  lg: "2.25rem",
  xl: "3rem",
  "2xl": "3.75rem",
};

export const bodySizes: Record<Size, string> = {
  xs: "0.75rem",
  sm: "0.875rem",
  md: "1rem",
  lg: "1.125rem",
  xl: "1.25rem",
  "2xl": "1.375rem",
};

type TypographySource = Pick<Section, "typography">;

/**
 * Text colour for a section: the owner's `typography.textColor` wins, otherwise
 * the caller's fallback (which is what makes dark overlays readable).
 */
export function textColorStyle(
  section: TypographySource,
  fallback: string,
): CSSProperties {
  return { color: section.typography?.textColor ?? fallback };
}

/**
 * Background for a section. A `backgroundColor` set in the builder fills the
 * section; `undefined` leaves the theme background showing through.
 */
export function sectionBackground(section: TypographySource): string | undefined {
  return section.typography?.backgroundColor || undefined;
}

/** Heading style for a section: theme font unless the section overrides it. */
export function headingStyle(section: TypographySource, tokens: ThemeTokens): CSSProperties {
  const typography: Typography | undefined = section.typography;
  return {
    fontFamily: typography?.family ?? tokens.fonts.heading,
    ...(typography?.headingSize ? { fontSize: headingSizes[typography.headingSize] } : {}),
    textAlign: typography?.align,
    ...(typography?.textColor ? { color: typography.textColor } : {}),
  };
}

export function bodyStyle(section: TypographySource): CSSProperties {
  const typography: Typography | undefined = section.typography;
  return {
    ...(typography?.family ? { fontFamily: typography.family } : {}),
    ...(typography?.bodySize ? { fontSize: bodySizes[typography.bodySize] } : {}),
    textAlign: typography?.align,
    ...(typography?.textColor ? { color: typography.textColor } : {}),
  };
}

/** Section-level media is an image or a silent looping video — same shell for both. */
export function mediaClassName(kind: "cover" | "contain" = "cover"): string {
  return kind === "cover"
    ? "absolute inset-0 h-full w-full object-cover"
    : "h-full w-full object-contain";
}

/** Overlay wash rendered between a hero's background media and its text. */
export function overlayBackground(overlay: "none" | "light" | "dark" | "primary" | undefined) {
  switch (overlay) {
    case "none":
      return "transparent";
    case "light":
      return "linear-gradient(180deg, rgba(255,255,255,0.72), rgba(255,255,255,0.86))";
    case "primary":
      return "color-mix(in srgb, var(--c-primary) 78%, transparent)";
    case "dark":
    default:
      return "linear-gradient(180deg, rgba(12,14,14,0.34), rgba(12,14,14,0.62))";
  }
}

/**
 * Opaque equivalent of `overlayBackground`, for a hero with no media: a translucent
 * wash over the page background would just look like a washed-out tint, so a
 * media-less hero paints the colour directly.
 */
export function washBackground(overlay: "none" | "light" | "dark" | "primary" | undefined) {
  switch (overlay) {
    case "none":
      return "transparent";
    case "light":
      return "var(--c-surface)";
    case "primary":
      return "var(--c-primary)";
    case "dark":
    default:
      return "#12100e";
  }
}

export function overlayTextColor(overlay: "none" | "light" | "dark" | "primary" | undefined) {
  if (overlay === "light" || overlay === "none") return "var(--c-text)";
  return "var(--c-bg)";
}

export function isVideo(
  media: { type?: "image" | "video" } | undefined,
): media is { type: "video"; url: string; alt?: string; posterUrl?: string } {
  return media?.type === "video";
}
