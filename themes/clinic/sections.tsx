import { offeringPriceLabel } from "@shared/schema";
import type { SectionProps } from "../types";
import { bodyStyle, headingStyle, overlayBackground, overlayTextColor, sectionBackground, washBackground } from "../style";
import { SectionMedia } from "../parts";
import { Offerings as DefaultOfferings } from "../default/sections/Offerings";

/** Clinic theme keeps a compact, credential-led hero that can still take a background media. */
export function Hero({ section, tokens, mode, context }: SectionProps) {
  if (section.type !== "hero") return null;
  const hero = section;

  const overlay = hero.overlay ?? (hero.media ? "dark" : "none");
  const washes = overlay !== "none";
  const dark = washes && overlay !== "light";
  const mutedColor =
    hero.typography?.textColor ??
    (dark ? "color-mix(in srgb, var(--c-bg) 84%, transparent)" : "var(--c-muted)");
  const textColor =
    hero.typography?.textColor ?? (dark ? overlayTextColor(overlay) : "var(--c-text)");
  const background =
    sectionBackground(hero) ?? (washes ? washBackground(overlay) : "transparent");
  // The decorative surface gradient is only for a hero sitting on the theme
  // background — it would wash out an owner's own background colour.
  const showSurfaceGradient = !washes && !hero.media && !sectionBackground(hero);
  // Highlight cards must follow the text colour, or white-on-white disappears.
  const onCustomColor = Boolean(hero.typography?.textColor);

  return (
    <section
      className="relative isolate overflow-hidden border-b"
      style={{ borderColor: "var(--c-border)", background }}
      data-section={hero.id}
    >
      {hero.media ? (
        <>
          <SectionMedia media={hero.media} eager className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden className="absolute inset-0" style={{ background: overlayBackground(overlay) }} />
        </>
      ) : showSurfaceGradient ? (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: "linear-gradient(180deg, var(--c-surface), transparent)" }}
        />
      ) : null}

      <div
        className={`relative mx-auto max-w-5xl px-6 py-16 md:py-20 ${hero.align === "center" ? "text-center" : ""}`}
        style={{ color: textColor }}
      >
        {mode === "sandbox" ? (
          <p
            className="mb-6 inline-block rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider"
            style={{ borderColor: "var(--c-border)", color: mutedColor }}
          >
            Draft preview
          </p>
        ) : null}

        {hero.eyebrow ? (
          <p
            data-field="eyebrow"
            className="mb-4 text-xs font-semibold uppercase tracking-[0.18em]"
            style={{ color: hero.typography?.textColor ?? (dark ? mutedColor : "var(--c-primary)") }}
          >
            {hero.eyebrow}
          </p>
        ) : null}

        <h1
          data-field="title"
          className="max-w-3xl text-4xl leading-[1.1] font-semibold tracking-tight text-balance md:text-5xl"
          style={headingStyle(hero, tokens)}
        >
          {hero.title}
        </h1>

        {hero.subtitle ? (
          <p
            data-field="subtitle"
            className={`mt-5 max-w-2xl text-lg leading-relaxed ${hero.align === "center" ? "mx-auto" : ""}`}
            style={{ ...bodyStyle(hero), color: mutedColor }}
          >
            {hero.subtitle}
          </p>
        ) : null}

        {hero.primaryButton || hero.secondaryButton ? (
          <div className={`mt-8 flex flex-wrap gap-3 ${hero.align === "center" ? "justify-center" : ""}`}>
            {hero.primaryButton ? (
              <a
                href={context.href(hero.primaryButton)}
                data-focus="primaryButton"
                className="px-5 py-2.5 text-sm font-semibold shadow-sm transition hover:opacity-90"
                style={{
                  // On a dark wash a primary-filled button vanishes into the band, so
                  // it inverts exactly as the default theme's hero does.
                  background: dark ? "var(--c-bg)" : "var(--c-primary)",
                  color: dark ? "var(--c-text)" : "var(--c-primary-text)",
                  borderRadius: "var(--r-card)",
                }}
              >
                <span data-field="primaryButton.label">{hero.primaryButton.label}</span>
              </a>
            ) : null}
            {hero.secondaryButton ? (
              <a
                href={context.href(hero.secondaryButton)}
                data-focus="secondaryButton"
                className="border px-5 py-2.5 text-sm font-semibold transition hover:bg-black/[0.02]"
                style={{
                  borderColor: dark ? "color-mix(in srgb, var(--c-bg) 55%, transparent)" : "var(--c-border)",
                  color: dark ? "var(--c-bg)" : "var(--c-text)",
                  borderRadius: "var(--r-card)",
                }}
              >
                <span data-field="secondaryButton.label">{hero.secondaryButton.label}</span>
              </a>
            ) : null}
          </div>
        ) : null}

        {hero.highlights.length > 0 ? (
          <dl className="mt-12 grid gap-4 sm:grid-cols-3">
            {hero.highlights.map((item, index) => (
              <div
                key={item}
                className="border p-4"
                style={{
                  borderColor:
                    dark || onCustomColor
                      ? "color-mix(in srgb, currentColor 28%, transparent)"
                      : "var(--c-border)",
                  borderRadius: "var(--r-card)",
                  background:
                    dark || onCustomColor
                      ? "color-mix(in srgb, currentColor 12%, transparent)"
                      : "var(--c-bg)",
                }}
              >
                <dd className="text-sm" data-field="highlights" data-index={index}>
                  {item}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </section>
  );
}

/** Clinic theme prefers rows, but honours `layout: "grid"` by delegating to the default card grid. */
export function Offerings(props: SectionProps) {
  if (props.section.type !== "offerings") return null;
  if (props.section.layout === "grid") return <DefaultOfferings {...props} />;

  const { section, site, tokens, context } = props;
  const block = section;

  const visible =
    block.selection.mode === "selected"
      ? block.selection.ids
          .map((id) => site.offerings.find((offering) => offering.id === id))
          .filter((offering): offering is NonNullable<typeof offering> => Boolean(offering))
      : site.offerings;

  return (
    <section className="border-b" style={{ borderColor: "var(--c-border)" }} data-section={block.id}>
      <div className="mx-auto max-w-5xl px-6 py-16">
        {block.heading ? (
          <h2 data-field="heading" className="text-3xl font-semibold tracking-tight" style={headingStyle(block, tokens)}>
            {block.heading}
          </h2>
        ) : null}
        {block.subheading ? (
          <p data-field="subheading" className="mt-3 max-w-2xl" style={{ color: "var(--c-muted)" }}>
            {block.subheading}
          </p>
        ) : null}

        <div className="mt-8 divide-y border-y" style={{ borderColor: "var(--c-border)" }}>
          {visible.length === 0 ? (
            <p className="py-10 text-center text-sm" style={{ color: "var(--c-muted)" }}>
              {block.emptyNote}
            </p>
          ) : (
            visible.map((offering) => (
              <div key={offering.id} className="flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold">{offering.title}</h3>
                    {offering.badge ? (
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                        style={{ background: "var(--c-surface)", color: "var(--c-primary)" }}
                      >
                        {offering.badge}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 max-w-xl text-sm" style={{ color: "var(--c-muted)" }}>
                    {offering.summary}
                  </p>
                </div>
                <div className="flex items-center gap-5">
                  {block.showPrice ? <p className="text-sm font-semibold whitespace-nowrap">{offeringPriceLabel(offering)}</p> : null}
                  <a
                    href={context.offeringHref(offering.id)}
                    className="px-4 py-2 text-sm font-semibold"
                    style={{
                      background: "var(--c-primary)",
                      color: "var(--c-primary-text)",
                      borderRadius: "var(--r-card)",
                    }}
                  >
                    View details
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
