import { formatPrice } from "../../shared/schema";
import type { SectionProps } from "../types";

/** Clinic theme keeps a compact, list-forward hero to lead with credentials and availability. */
export function Hero({ site, mode }: SectionProps) {
  const hero = site.sections.hero;

  return (
    <section className="border-b bg-[linear-gradient(180deg,var(--c-surface),transparent)]" style={{ borderColor: "var(--c-border)" }}>
      <div className="mx-auto max-w-5xl px-6 py-16 md:py-20">
        {mode === "sandbox" ? (
          <p className="mb-6 inline-block rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider" style={{ borderColor: "var(--c-border)", color: "var(--c-muted)" }}>
            Draft preview
          </p>
        ) : null}
        {hero.eyebrow ? (
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--c-primary)" }}>
            {hero.eyebrow}
          </p>
        ) : null}
        <h1 className="max-w-3xl text-4xl leading-[1.1] font-semibold tracking-tight text-balance md:text-5xl">
          {hero.headline}
        </h1>
        {hero.subheadline ? (
          <p className="mt-5 max-w-2xl text-lg leading-relaxed" style={{ color: "var(--c-muted)" }}>
            {hero.subheadline}
          </p>
        ) : null}
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href={hero.primaryCta.href}
            className="px-5 py-2.5 text-sm font-semibold shadow-sm transition hover:opacity-90"
            style={{ background: "var(--c-primary)", color: "var(--c-primary-text)", borderRadius: "var(--r-card)" }}
          >
            {hero.primaryCta.label}
          </a>
          {hero.secondaryCta ? (
            <a
              href={hero.secondaryCta.href}
              className="border px-5 py-2.5 text-sm font-semibold transition hover:bg-black/[0.02]"
              style={{ borderColor: "var(--c-border)", borderRadius: "var(--r-card)" }}
            >
              {hero.secondaryCta.label}
            </a>
          ) : null}
        </div>
        {hero.highlights.length > 0 ? (
          <dl className="mt-12 grid gap-4 sm:grid-cols-3">
            {hero.highlights.map((item, index) => (
              <div key={item} className="border p-4" style={{ borderColor: "var(--c-border)", borderRadius: "var(--r-card)", background: "var(--c-bg)" }}>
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

export function Offerings({ site, mode }: SectionProps) {
  const section = site.sections.offerings;
  const visible = section.showKinds.length
    ? site.offerings.filter((o) => section.showKinds.includes(o.kind))
    : site.offerings;

  return (
    <section className="border-b" style={{ borderColor: "var(--c-border)" }}>
      <div className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="text-3xl font-semibold tracking-tight">{section.heading}</h2>
        {section.subheading ? (
          <p className="mt-3 max-w-2xl" style={{ color: "var(--c-muted)" }}>
            {section.subheading}
          </p>
        ) : null}

        <div className="mt-8 divide-y border-y" style={{ borderColor: "var(--c-border)" }}>
          {visible.length === 0 ? (
            <p className="py-10 text-center text-sm" style={{ color: "var(--c-muted)" }}>
              {section.emptyNote}
            </p>
          ) : (
            visible.map((offering) => (
              <div key={offering.id} className="flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold">{offering.title}</h3>
                    {offering.badge ? (
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider" style={{ background: "var(--c-surface)", color: "var(--c-primary)" }}>
                        {offering.badge}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 max-w-xl text-sm" style={{ color: "var(--c-muted)" }}>
                    {offering.summary}
                  </p>
                </div>
                <div className="flex items-center gap-5">
                  <p className="text-sm font-semibold whitespace-nowrap">{formatPrice(offering)}</p>
                  <a
                    href={`?offering=${offering.id}&intent=${offering.action}#contact`}
                    className="px-4 py-2 text-sm font-semibold"
                    style={{ background: "var(--c-primary)", color: "var(--c-primary-text)", borderRadius: "var(--r-card)" }}
                    data-stub-checkout={mode === "sandbox" ? "true" : undefined}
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
