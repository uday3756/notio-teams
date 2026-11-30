import { formatPrice } from "@shared/schema";
import type { SectionProps } from "../types";
import { bodyStyle, headingStyle, overlayBackground } from "../style";
import { SectionMedia } from "../parts";

/** Clinic theme keeps a compact, credential-led hero that can still take a background media. */
export function Hero({ section, tokens, mode, context }: SectionProps) {
  if (section.type !== "hero") return null;
  const hero = section;

  const overlay = hero.overlay ?? (hero.media ? "dark" : "none");
  const onMedia = Boolean(hero.media) && overlay !== "none" && overlay !== "light";
  const mutedColor = onMedia ? "color-mix(in srgb, var(--c-bg) 84%, transparent)" : "var(--c-muted)";

  return (
    <section
      className="relative isolate overflow-hidden border-b"
      style={{ borderColor: "var(--c-border)" }}
      data-section={hero.id}
    >
      {hero.media ? (
        <>
          <SectionMedia media={hero.media} eager className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden className="absolute inset-0" style={{ background: overlayBackground(overlay) }} />
        </>
      ) : (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: "linear-gradient(180deg, var(--c-surface), transparent)" }}
        />
      )}

      <div
        className={`relative mx-auto max-w-5xl px-6 py-16 md:py-20 ${hero.align === "center" ? "text-center" : ""}`}
        style={{ color: onMedia ? "var(--c-bg)" : "var(--c-text)" }}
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
            className="mb-4 text-xs font-semibold uppercase tracking-[0.18em]"
            style={{ color: onMedia ? mutedColor : "var(--c-primary)" }}
          >
            {hero.eyebrow}
          </p>
        ) : null}

        <h1
          className="max-w-3xl text-4xl leading-[1.1] font-semibold tracking-tight text-balance md:text-5xl"
          style={headingStyle(hero, tokens)}
        >
          {hero.title}
        </h1>

        {hero.subtitle ? (
          <p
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
                className="px-5 py-2.5 text-sm font-semibold shadow-sm transition hover:opacity-90"
                style={{
                  background: "var(--c-primary)",
                  color: "var(--c-primary-text)",
                  borderRadius: "var(--r-card)",
                }}
              >
                {hero.primaryButton.label}
              </a>
            ) : null}
            {hero.secondaryButton ? (
              <a
                href={context.href(hero.secondaryButton)}
                className="border px-5 py-2.5 text-sm font-semibold transition hover:bg-black/[0.02]"
                style={{ borderColor: "var(--c-border)", borderRadius: "var(--r-card)" }}
              >
                {hero.secondaryButton.label}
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
                  borderColor: "var(--c-border)",
                  borderRadius: "var(--r-card)",
                  background: "var(--c-bg)",
                }}
              >
                <dt className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--c-muted)" }}>
                  Highlight {index + 1}
                </dt>
                <dd className="mt-1 text-sm">{item}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </section>
  );
}

/** List-forward offerings: one row per offering, price right-aligned. */
export function Offerings({ section, site, tokens, context }: SectionProps) {
  if (section.type !== "offerings") return null;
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
          <h2 className="text-3xl font-semibold tracking-tight" style={headingStyle(block, tokens)}>
            {block.heading}
          </h2>
        ) : null}
        {block.subheading ? (
          <p className="mt-3 max-w-2xl" style={{ color: "var(--c-muted)" }}>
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
                  {block.showPrice ? <p className="text-sm font-semibold whitespace-nowrap">{formatPrice(offering)}</p> : null}
                  <a
                    href={context.href({ label: offering.title, kind: "offering", offeringId: offering.id, newTab: false })}
                    className="px-4 py-2 text-sm font-semibold"
                    style={{
                      background: "var(--c-primary)",
                      color: "var(--c-primary-text)",
                      borderRadius: "var(--r-card)",
                    }}
                    data-stub-checkout="true"
                  >
                    {offering.action === "book" ? "Book" : "Inquire"}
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
