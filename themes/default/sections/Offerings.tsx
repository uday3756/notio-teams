import { offeringKindLabels, offeringPriceLabel, type Offering } from "@shared/schema";
import type { SectionProps } from "../../types";
import { Container, SectionShell, SectionTitle } from "../../parts";

/*
 * Card structure (linked card, fixed-ratio image on top, title, then a price row)
 * is adapted from Frappe Shop's `shop_product_card` Builder component.
 * Copyright (c) 2026 Frappe Technologies Pvt. Ltd. MIT License — see THIRD_PARTY_NOTICES.md.
 */

/**
 * Tablet and mobile are one column; only desktop follows `columns`. Container
 * queries (not viewport media queries) so the sandbox, which renders the site
 * beside an editor panel, shows the same columns a visitor would see.
 */
const columnClasses = {
  1: "grid-cols-1",
  2: "grid-cols-1 @min-[56rem]:grid-cols-2",
  3: "grid-cols-1 @min-[56rem]:grid-cols-3",
} as const;

export function OfferingImage({
  offering,
  className = "",
  eager = false,
}: {
  offering: Offering;
  className?: string;
  eager?: boolean;
}) {
  const image = offering.images[0];
  if (image) {
    return (
      <img
        src={image.url}
        alt={image.alt || offering.title}
        className={`block w-full object-cover ${className}`}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
      />
    );
  }
  return (
    <div
      className={`grid w-full place-items-center text-3xl font-semibold ${className}`}
      style={{
        background: "color-mix(in srgb, var(--c-accent) 18%, var(--c-surface))",
        color: "color-mix(in srgb, var(--c-text) 45%, transparent)",
        fontFamily: "var(--f-heading)",
      }}
      aria-hidden
    >
      {offering.title.slice(0, 1).toUpperCase()}
    </div>
  );
}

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
  const facts = [offering.place, offering.term === "monthly" ? "Monthly" : offering.term === "fixed" ? "Fixed term" : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <a
      href={context.offeringHref(offering.id)}
      className="group flex flex-col overflow-hidden border transition hover:-translate-y-0.5 hover:shadow-md"
      style={{
        background: "var(--c-surface)",
        borderColor: offering.featured ? "var(--c-primary)" : "var(--c-border)",
        borderRadius: "var(--r-card)",
        color: "var(--c-text)",
      }}
      data-offering={offering.id}
    >
      <OfferingImage offering={offering} className="aspect-[4/3]" />

      <div className="flex flex-1 flex-col gap-3 p-5">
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
          {!compact ? (
            <p className="mt-2 line-clamp-3 text-sm leading-relaxed" style={{ color: "var(--c-muted)" }}>
              {offering.summary}
            </p>
          ) : null}
          {facts ? (
            <p className="mt-2 text-xs" style={{ color: "var(--c-muted)" }}>
              {facts}
            </p>
          ) : null}
        </div>

        <div
          className="mt-auto flex items-end justify-between gap-4 border-t pt-4"
          style={{ borderColor: "var(--c-border)" }}
        >
          {showPrice ? (
            <p className="text-lg font-semibold" style={{ fontFamily: "var(--f-heading)" }}>
              {offeringPriceLabel(offering)}
            </p>
          ) : (
            <span />
          )}
          <span className="text-sm font-semibold whitespace-nowrap" style={{ color: "var(--c-primary)" }}>
            View details <span aria-hidden>&rarr;</span>
          </span>
        </div>
      </div>
    </a>
  );
}

export function OfferingRow({ offering, context, showPrice }: {
  offering: Offering;
  context: SectionProps["context"];
  showPrice: boolean;
}) {
  const href = context.offeringHref(offering.id);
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
        {showPrice ? <p className="text-sm font-semibold whitespace-nowrap">{offeringPriceLabel(offering)}</p> : null}
        <a
          href={href}
          className="px-4 py-2 text-sm font-semibold whitespace-nowrap"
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
      <Container className="@container">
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
          <div className={`grid gap-5 ${columnClasses[block.columns]}`} data-columns={block.columns}>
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
