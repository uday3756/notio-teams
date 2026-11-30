import { formatPrice, type Offering, type OfferingKind } from "../../../shared/schema";
import type { SectionProps } from "../../types";

const kindLabels: Record<OfferingKind, string> = {
  "1v1": "1:1 session",
  class: "Group class",
  tutoring: "Tutoring",
  product: "Product",
};

function OfferingCard({ offering, mode }: { offering: Offering; mode: SectionProps["mode"] }) {
  const actionLabel = offering.action === "book" ? "Book" : "Inquire";

  return (
    <article
      className="group flex flex-col gap-4 border p-6 transition hover:-translate-y-0.5 hover:shadow-md"
      style={{
        background: "var(--c-surface)",
        borderColor: offering.featured ? "var(--c-primary)" : "var(--c-border)",
        borderRadius: "var(--r-card)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className="rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider"
          style={{ background: "color-mix(in srgb, var(--c-accent) 22%, transparent)", color: "var(--c-text)" }}
        >
          {kindLabels[offering.kind]}
        </span>
        {offering.badge ? (
          <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--c-primary)" }}>
            {offering.badge}
          </span>
        ) : null}
      </div>

      <div>
        <h3 className="text-xl leading-snug font-semibold" style={{ fontFamily: "var(--f-heading)" }}>
          {offering.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--c-muted)" }}>
          {offering.summary}
        </p>
      </div>

      {offering.bullets.length > 0 ? (
        <ul className="space-y-1.5 text-sm" style={{ color: "var(--c-muted)" }}>
          {offering.bullets.map((bullet) => (
            <li key={bullet} className="flex gap-2">
              <span aria-hidden style={{ color: "var(--c-accent)" }}>+</span>
              {bullet}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-auto flex items-end justify-between gap-4 border-t pt-4" style={{ borderColor: "var(--c-border)" }}>
        <div>
          <p className="text-lg font-semibold" style={{ fontFamily: "var(--f-heading)" }}>
            {formatPrice(offering)}
          </p>
          <p className="text-xs" style={{ color: "var(--c-muted)" }}>
            {[offering.durationMinutes ? `${offering.durationMinutes} min` : null, offering.format]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <a
          href={`?offering=${offering.id}&intent=${offering.action}#contact`}
          className="px-4 py-2 text-sm font-semibold transition hover:opacity-90"
          style={{
            background: "var(--c-primary)",
            color: "var(--c-primary-text)",
            borderRadius: "calc(var(--r-card) * 0.6)",
          }}
          data-stub-checkout={mode === "sandbox" ? "true" : undefined}
        >
          {actionLabel}
        </a>
      </div>
    </article>
  );
}

export function Offerings({ site, mode }: SectionProps) {
  const section = site.sections.offerings;
  const visible = section.showKinds.length
    ? site.offerings.filter((o) => section.showKinds.includes(o.kind))
    : site.offerings;

  return (
    <section className="border-b" style={{ borderColor: "var(--c-border)" }}>
      <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              className="text-3xl leading-tight font-semibold tracking-tight md:text-4xl"
              style={{ fontFamily: "var(--f-heading)" }}
            >
              {section.heading}
            </h2>
            {section.subheading ? (
              <p className="mt-3 max-w-xl text-base" style={{ color: "var(--c-muted)" }}>
                {section.subheading}
              </p>
            ) : null}
          </div>
          <p className="text-sm" style={{ color: "var(--c-muted)" }}>
            {visible.length} {visible.length === 1 ? "offering" : "offerings"}
          </p>
        </header>

        {visible.length === 0 ? (
          <p
            className="border border-dashed p-10 text-center text-sm"
            style={{ borderColor: "var(--c-border)", borderRadius: "var(--r-card)", color: "var(--c-muted)" }}
          >
            {section.emptyNote}
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((offering) => (
              <OfferingCard key={offering.id} offering={offering} mode={mode} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
