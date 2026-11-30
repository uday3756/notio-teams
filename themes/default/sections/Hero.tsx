import type { SectionProps } from "../../types";

export function Hero({ site, mode }: SectionProps) {
  const hero = site.sections.hero;

  return (
    <section className="relative overflow-hidden border-b" style={{ borderColor: "var(--c-border)" }}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full opacity-25 blur-3xl"
        style={{ background: "var(--c-accent)" }}
      />
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 md:grid-cols-[1.15fr_0.85fr] md:items-center md:py-24">
        <div>
          {hero.eyebrow ? (
            <p
              className="mb-5 text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: "var(--c-primary)" }}
            >
              {hero.eyebrow}
            </p>
          ) : null}
          <h1
            className="text-4xl leading-[1.08] font-semibold tracking-tight text-balance md:text-6xl"
            style={{ fontFamily: "var(--f-heading)" }}
          >
            {hero.headline}
          </h1>
          {hero.subheadline ? (
            <p className="mt-6 max-w-xl text-lg leading-relaxed" style={{ color: "var(--c-muted)" }}>
              {hero.subheadline}
            </p>
          ) : null}

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a
              href={hero.primaryCta.href}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold shadow-sm transition hover:opacity-90"
              style={{
                background: "var(--c-primary)",
                color: "var(--c-primary-text)",
                borderRadius: "var(--r-card)",
              }}
            >
              {hero.primaryCta.label}
              <span aria-hidden>&rarr;</span>
            </a>
            {hero.secondaryCta ? (
              <a
                href={hero.secondaryCta.href}
                className="inline-flex items-center gap-2 border px-6 py-3 text-sm font-semibold transition hover:bg-black/[0.03]"
                style={{
                  borderColor: "var(--c-border)",
                  borderRadius: "var(--r-card)",
                  color: "var(--c-text)",
                }}
              >
                {hero.secondaryCta.label}
              </a>
            ) : null}
          </div>

          {hero.highlights.length > 0 ? (
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm" style={{ color: "var(--c-muted)" }}>
              {hero.highlights.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="inline-block h-1.5 w-1.5 rounded-full"
                    style={{ background: "var(--c-accent)" }}
                  />
                  {item}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="relative">
          {hero.imageUrl ? (
            <img
              src={hero.imageUrl}
              alt={hero.imageAlt ?? site.business.name}
              className="aspect-4/5 w-full object-cover shadow-xl"
              style={{ borderRadius: "calc(var(--r-card) * 1.4)" }}
            />
          ) : (
            <div
              className="flex aspect-4/5 w-full flex-col justify-end gap-4 border p-8"
              style={{
                background: "var(--c-surface)",
                borderColor: "var(--c-border)",
                borderRadius: "calc(var(--r-card) * 1.4)",
              }}
            >
              <p
                className="text-2xl leading-snug font-medium"
                style={{ fontFamily: "var(--f-heading)" }}
              >
                {site.business.tagline || site.business.name}
              </p>
              {site.business.location ? (
                <p className="text-sm" style={{ color: "var(--c-muted)" }}>
                  {site.business.location}
                </p>
              ) : null}
            </div>
          )}
          {mode === "sandbox" ? (
            <span
              className="absolute top-4 right-4 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider"
              style={{ background: "var(--c-text)", color: "var(--c-bg)" }}
            >
              Draft
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}
