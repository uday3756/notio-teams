import type { CSSProperties, ReactNode } from "react";
import type { LinkTarget, Media, Typography } from "@shared/schema";
import type { SiteContext, ThemeTokens } from "./types";
import { bodySizes, bodyStyle, headingSizes, headingStyle, isVideo, sectionBackground } from "./style";
import { isExternalHref } from "./link";

/** Anything carrying a per-section typography override. */
export interface TypographyCarrier {
  typography?: Typography;
}

/** Image or video, in the one shell both themes use. */
export function SectionMedia({
  media,
  className,
  eager = false,
  style,
  focus,
}: {
  media: Media;
  className?: string;
  eager?: boolean;
  style?: CSSProperties;
  /** Setting the builder opens when this is clicked. */
  focus?: string;
}) {
  if (isVideo(media)) {
    return (
      <video
        className={className}
        style={style}
        src={media.url}
        poster={media.posterUrl}
        data-focus={focus}
        aria-label={media.alt || undefined}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
      />
    );
  }

  return (
    <img
      src={media.url}
      alt={media.alt}
      className={className}
      style={style}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      data-focus={focus}
    />
  );
}

/**
 * The single button component for the whole site. `invert` flips it for dark
 * overlays; otherwise it reads from the theme tokens.
 */
export function LinkButton({
  target,
  context,
  tokens,
  variant = "solid",
  invert = false,
  fullWidth = false,
  field,
}: {
  target: LinkTarget | undefined;
  context: SiteContext;
  tokens: ThemeTokens;
  variant?: "solid" | "ghost" | "link";
  invert?: boolean;
  fullWidth?: boolean;
  /** Which button of its section this is, so the builder can open it and its words can be typed in place. */
  field?: string;
}) {
  if (!target) return null;

  const href = context.href(target);
  const external = isExternalHref(href);

  const base = "inline-flex items-center justify-center gap-2 text-sm font-semibold transition hover:opacity-90";
  const shape = fullWidth ? "w-full px-6 py-3" : "px-6 py-3";

  const style: CSSProperties =
    variant === "solid"
      ? {
          background: invert ? "var(--c-bg)" : "var(--c-primary)",
          color: invert ? "var(--c-text)" : "var(--c-primary-text)",
          borderRadius: "var(--r-card)",
        }
      : variant === "ghost"
        ? {
            border: `1px solid ${invert ? "color-mix(in srgb, var(--c-bg) 55%, transparent)" : "var(--c-border)"}`,
            color: invert ? "var(--c-bg)" : "var(--c-text)",
            borderRadius: "var(--r-card)",
          }
        : {
            color: invert ? "var(--c-bg)" : "var(--c-primary)",
            textDecoration: "underline",
            textUnderlineOffset: "3px",
          };

  return (
    <a
      href={href}
      className={`${base} ${variant === "link" ? "" : shape}`}
      style={style}
      {...(target.newTab && external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
      data-tokens-radius={tokens.radius}
      data-focus={field}
    >
      {field ? <span data-field={`${field}.label`}>{target.label}</span> : target.label}
      {variant !== "link" ? <span aria-hidden>{variant === "solid" ? "\u2192" : "\u2197"}</span> : null}
    </a>
  );
}

export function SectionTitle({
  heading,
  subheading,
  section,
  tokens,
  align = "left",
  subField = "subheading",
}: {
  heading: string;
  subheading?: string;
  section: TypographyCarrier;
  tokens: ThemeTokens;
  align?: "left" | "center";
  /** What the section itself calls the words under its heading. */
  subField?: string;
}) {
  const textAlign = section.typography?.align ?? align;
  if (!heading && !subheading) return null;

  return (
    <header className={`mb-10 ${textAlign === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}`}>
      {heading ? (
        <h2
          data-field="heading"
          className="text-3xl leading-tight font-semibold tracking-tight text-balance"
          style={{
            ...headingStyle(section, tokens),
            ...(section.typography?.headingSize ? {} : { fontSize: headingSizes.lg }),
          }}
        >
          {heading}
        </h2>
      ) : null}
      {subheading ? (
        <p
          data-field={subField}
          className="mt-3 text-base leading-relaxed"
          style={{ ...bodyStyle(section), color: "var(--c-muted)" }}
        >
          {subheading}
        </p>
      ) : null}
    </header>
  );
}

/** `\n\n` in a body string becomes paragraphs — the builder edits one textarea. */
export function Prose({
  text,
  section,
  className,
  style,
}: {
  text: string;
  section: TypographyCarrier;
  className?: string;
  style?: CSSProperties;
}) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) return null;

  return (
    <div className={className} style={{ ...bodyStyle(section), ...style }} data-focus="body">
      {paragraphs.map((paragraph, index) => (
        <p key={index} className={index > 0 ? "mt-4" : undefined}>
          {paragraph}
        </p>
      ))}
    </div>
  );
}

export function BulletList({
  bullets,
  section,
  columns = 2,
}: {
  bullets: string[];
  section: TypographyCarrier;
  columns?: 1 | 2;
}) {
  if (bullets.length === 0) return null;

  return (
    <ul className={`mt-6 grid gap-3 ${columns === 2 ? "sm:grid-cols-2" : ""}`}>
      {bullets.map((bullet, index) => (
        <li
          key={bullet}
          data-field="bullets"
          data-index={index}
          className="border p-4 text-sm"
          style={{
            borderColor: "var(--c-border)",
            borderRadius: "var(--r-card)",
            background: "var(--c-surface)",
            ...bodyStyle(section),
            fontSize: bodySizes.sm,
          }}
        >
          {bullet}
        </li>
      ))}
    </ul>
  );
}

export function SectionShell({
  children,
  id,
  section,
  bordered = true,
  style,
}: {
  children: ReactNode;
  id?: string;
  /** When given, the owner's `typography.backgroundColor` fills the section. */
  section?: TypographyCarrier;
  bordered?: boolean;
  style?: CSSProperties;
}) {
  const background = section ? sectionBackground(section) : undefined;
  return (
    <section
      id={id}
      className={bordered ? "border-b" : undefined}
      style={{ borderColor: "var(--c-border)", ...(background ? { background } : {}), ...style }}
      data-section={id}
    >
      {children}
    </section>
  );
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-6xl px-6 py-16 md:py-20 ${className ?? ""}`}>{children}</div>;
}
