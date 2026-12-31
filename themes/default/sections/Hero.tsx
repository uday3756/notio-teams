import type { SectionProps } from "../../types";
import { LinkButton, SectionMedia } from "../../parts";
import { bodyStyle, headingStyle, overlayBackground, overlayTextColor, sectionBackground, washBackground } from "../../style";

const heightClasses = {
  sm: "min-h-[18rem]",
  md: "min-h-[26rem]",
  lg: "min-h-[34rem]",
  full: "min-h-[88vh]",
} as const;

const alignClasses = {
  left: "items-start text-left",
  center: "items-center text-center",
} as const;

export function Hero({ section, tokens, mode, context }: SectionProps) {
  if (section.type !== "hero") return null;
  const hero = section;

  const overlay = hero.overlay ?? (hero.media ? "dark" : "none");
  // `overlay` doubles as the section wash when there is no media, so an owner can
  // take a solid primary hero without uploading anything.
  const washes = overlay !== "none";
  const dark = washes && overlay !== "light";

  const textColor = hero.typography?.textColor ?? (dark ? overlayTextColor(overlay) : "var(--c-text)");
  const mutedColor =
    hero.typography?.textColor ??
    (dark ? "color-mix(in srgb, var(--c-bg) 82%, transparent)" : "var(--c-muted)");
  const background =
    sectionBackground(hero) ?? (washes ? washBackground(overlay) : "var(--c-bg)");

  return (
    <section
      className={`relative isolate flex w-full overflow-hidden border-b ${heightClasses[hero.height]}`}
      style={{ borderColor: "var(--c-border)", background }}
      data-section={hero.id}
    >
      {hero.media ? (
        <>
          <SectionMedia media={hero.media} eager className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden className="absolute inset-0" style={{ background: overlayBackground(overlay) }} />
        </>
      ) : washes ? null : (
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -right-32 h-[26rem] w-[26rem] rounded-full opacity-20 blur-3xl"
          style={{ background: "var(--c-accent)" }}
        />
      )}

      <div
        className={`relative mx-auto flex w-full max-w-6xl flex-col justify-center gap-5 px-6 py-16 md:py-24 ${alignClasses[hero.align]}`}
        style={{ color: textColor }}
      >
        {mode === "sandbox" ? (
          <span
            className="rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider"
            style={{ background: "color-mix(in srgb, currentColor 14%, transparent)" }}
          >
            Draft preview
          </span>
        ) : null}

        {hero.eyebrow ? (
          <p
            data-field="eyebrow"
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: dark ? mutedColor : "var(--c-primary)" }}
          >
            {hero.eyebrow}
          </p>
        ) : null}

        <h1
          data-field="title"
          className="max-w-3xl text-4xl leading-[1.08] font-semibold tracking-tight text-balance md:text-6xl"
          style={headingStyle(hero, tokens)}
        >
          {hero.title}
        </h1>

        {hero.subtitle ? (
          <p
            data-field="subtitle"
            className="max-w-2xl text-lg leading-relaxed"
            style={{ ...bodyStyle(hero), color: mutedColor }}
          >
            {hero.subtitle}
          </p>
        ) : null}

        {hero.primaryButton || hero.secondaryButton ? (
          <div className={`mt-2 flex flex-wrap items-center gap-3 ${hero.align === "center" ? "justify-center" : ""}`}>
            <LinkButton target={hero.primaryButton} context={context} tokens={tokens} invert={dark} field="primaryButton" />
            <LinkButton
              target={hero.secondaryButton}
              context={context}
              tokens={tokens}
              variant="ghost"
              invert={dark}
              field="secondaryButton"
            />
          </div>
        ) : null}

        {hero.highlights.length > 0 ? (
          <ul
            className={`mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm ${hero.align === "center" ? "justify-center" : ""}`}
            style={{ color: mutedColor }}
          >
            {hero.highlights.map((item, index) => (
              <li key={item} className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ background: dark ? "var(--c-bg)" : "var(--c-accent)" }}
                />
                <span data-field="highlights" data-index={index}>
                  {item}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
