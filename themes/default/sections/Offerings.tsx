import { formatPrice, offeringKindLabels, type Offering } from "@shared/schema";
import type { SectionProps } from "../../types";
import { Container, SectionShell, SectionTitle } from "../../parts";

const columnClasses = {
  1: "grid-cols-1",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
} as const;

export function OfferingCard({
  offering,
  context,
  showPrice,
  compact = false,
}: {
  offering: Offering;
  context: SectionProps["context"];
  showPrice: boolean;
  compact?: boolean;
}) {
  const href = context.href({ label: offering.title, kind: "offering", offeringId: offering.id, newTab: false });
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
          {offering.category?.trim() || offeringKindLabels[offering.kind]}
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

      {!compact && offering.bullets.length > 0 ? (
        <ul className="space-y-1.5 text-sm" style={{ color: "var(--c-muted)" }}>
          {offering.bullets.map((bullet) => (
            <li key={bullet} className="flex gap-2">
              <span aria-hidden style={{ color: "var(--c-accent)" }}>
                +
              </span>
              {bullet}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-auto flex items-end justify-between gap-4 border-t pt-4" style={{ borderColor: "var(--c-border)" }}>
        <div>
          {showPrice ? (
            <p className="text-lg font-semibold" style={{ fontFamily: "var(--f-heading)" }}>
              {formatPrice(offering)}
            </p>
          ) : null}
          <p className="text-xs" style={{ color: "var(--c-muted)" }}>
            {[offering.durationMinutes ? `${offering.durationMinutes} min` : null, offering.format]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <a
          href={href}
          className="px-4 py-2 text-sm font-semibold transition hover:opacity-90"
          style={{
            background: "var(--c-primary)",
            color: "var(--c-primary-text)",
            borderRadius: "calc(var(--r-card) * 0.6)",
          }}
          data-stub-checkout="true"
        >
          {actionLabel}
        </a>
      </div>
    </article>
  );
}

export function OfferingRow({ offering, context, showPrice }: {
  offering: Offering;
  context: SectionProps["context"];
  showPrice: boolean;
}) {
  const href = context.href({ label: offering.title, kind: "offering", offeringId: offering.id, newTab: false });
  return (
    <div className="flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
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
        {showPrice ? <p className="text-sm font-semibold whitespace-nowrap">{formatPrice(offering)}</p> : null}
        <a
          href={href}
          className="px-4 py-2 text-sm font-semibold whitespace-nowrap"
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
  );
}

export function Offerings({ section, site, tokens, context }: SectionProps) {
  if (section.type !== "offerings") return null;
  const block = section;

  const visible =
    block.selection.mode === "selected"
      ? block.selection.ids
          .map((id) => site.offerings.find((offering) => offering.id === id))
          .filter((offering): offering is Offering => Boolean(offering))
      : site.offerings;

  return (
    <SectionShell id={block.id} section={block}>
      <Container>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <SectionTitle heading={block.heading} subheading={block.subheading} section={block} tokens={tokens} />
          <p className="text-sm" style={{ color: "var(--c-muted)" }}>
            {visible.length} {visible.length === 1 ? "offering" : "offerings"}
          </p>
        </div>

        {visible.length === 0 ? (
          <p
            className="border border-dashed p-10 text-center text-sm"
            style={{ borderColor: "var(--c-border)", borderRadius: "var(--r-card)", color: "var(--c-muted)" }}
          >
            {block.emptyNote}
          </p>
        ) : block.layout === "list" ? (
          <div className="divide-y border-y" style={{ borderColor: "var(--c-border)" }}>
            {visible.map((offering) => (
              <OfferingRow key={offering.id} offering={offering} context={context} showPrice={block.showPrice} />
            ))}
          </div>
        ) : (
          <div className={`grid gap-5 ${columnClasses[block.columns]}`}>
            {visible.map((offering) => (
              <OfferingCard
                key={offering.id}
                offering={offering}
                context={context}
                showPrice={block.showPrice}
              />
            ))}
          </div>
        )}
      </Container>
    </SectionShell>
  );
}
