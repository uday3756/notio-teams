import type { SectionProps } from "../../types";

export function Cta({ site }: SectionProps) {
  const cta = site.sections.cta;

  return (
    <section id="contact" className="border-b" style={{ borderColor: "var(--c-border)" }}>
      <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <div
          className="grid gap-8 p-8 md:grid-cols-[1.2fr_0.8fr] md:items-center md:p-12"
          style={{ background: "var(--c-surface)", borderRadius: "calc(var(--r-card) * 1.2)", border: "1px solid var(--c-border)" }}
        >
          <div>
            <h2
              className="text-3xl leading-tight font-semibold tracking-tight text-balance"
              style={{ fontFamily: "var(--f-heading)" }}
            >
              {cta.heading}
            </h2>
            {cta.body ? (
              <p className="mt-4 max-w-lg text-base leading-relaxed" style={{ color: "var(--c-muted)" }}>
                {cta.body}
              </p>
            ) : null}
            {cta.note ? (
              <p className="mt-6 text-xs uppercase tracking-wider" style={{ color: "var(--c-muted)" }}>
                {cta.note}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-3">
            <a
              href={cta.primaryCta.href}
              className="flex items-center justify-center px-6 py-3 text-sm font-semibold transition hover:opacity-90"
              style={{
                background: "var(--c-primary)",
                color: "var(--c-primary-text)",
                borderRadius: "var(--r-card)",
              }}
            >
              {cta.primaryCta.label}
            </a>
            {cta.secondaryCta ? (
              <a
                href={cta.secondaryCta.href}
                className="flex items-center justify-center border px-6 py-3 text-sm font-semibold transition hover:bg-black/[0.03]"
                style={{ borderColor: "var(--c-border)", borderRadius: "var(--r-card)" }}
              >
                {cta.secondaryCta.label}
              </a>
            ) : null}
            {site.business.contactEmail ? (
              <p className="text-center text-xs" style={{ color: "var(--c-muted)" }}>
                or email{" "}
                <a className="underline underline-offset-2" href={`mailto:${site.business.contactEmail}`}>
                  {site.business.contactEmail}
                </a>
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
