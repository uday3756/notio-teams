import { useState } from "react";
import {
  formatPlanPrice,
  offeringDateLabel,
  offeringKindLabels,
  offeringPriceLabel,
  offeringTermLabels,
  type OfferingPlan,
} from "@shared/schema";
import type { OfferingDetailProps } from "../types";
import { headingSizes } from "../style";
import { OfferingImage } from "./sections/Offerings";

/*
 * Layout adapted from Frappe Shop's product page (`product/:slug` Builder page):
 * breadcrumb, a two-column grid (gallery + details | picker) that collapses to one
 * column, a main image with a thumbnail strip, and option buttons that mark the
 * selected choice. The gallery and option behaviour follow `shop/public/js/storefront.js`
 * (`showImage`, `selectOption`), rewritten as React state.
 * Copyright (c) 2026 Frappe Technologies Pvt. Ltd. MIT License — see THIRD_PARTY_NOTICES.md.
 */

function Gallery({ offering }: Pick<OfferingDetailProps, "offering">) {
  const [active, setActive] = useState(0);
  const images = offering.images;
  const current = images[active] ?? images[0];

  if (!current) {
    return (
      <div className="overflow-hidden" style={{ borderRadius: "var(--r-card)" }}>
        <OfferingImage offering={offering} className="aspect-[4/3]" eager />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <img
        src={current.url}
        alt={current.alt || offering.title}
        className="block aspect-[4/3] w-full object-cover"
        style={{ borderRadius: "var(--r-card)", background: "var(--c-surface)" }}
        data-offering-main-image
      />
      {images.length > 1 ? (
        <div className="flex flex-wrap gap-2.5" role="group" aria-label="Images">
          {images.map((image, index) => {
            const selected = index === active;
            return (
              <button
                key={`${image.url}-${index}`}
                type="button"
                onClick={() => setActive(index)}
                aria-pressed={selected}
                aria-label={`Show image ${index + 1}`}
                className="h-16 w-16 overflow-hidden border-2 transition"
                style={{
                  borderColor: selected ? "var(--c-text)" : "var(--c-border)",
                  borderRadius: "calc(var(--r-card) * 0.5)",
                }}
              >
                <img src={image.url} alt="" className="h-full w-full object-cover" loading="lazy" />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 py-3">
      <dt className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--c-muted)" }}>
        {label}
      </dt>
      <dd className="text-sm">{value}</dd>
    </div>
  );
}

function PlanOption({
  plan,
  term,
  selected,
  onSelect,
}: {
  plan: OfferingPlan;
  term: OfferingDetailProps["offering"]["term"];
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="flex w-full items-start justify-between gap-4 border px-4 py-3 text-left transition"
      style={{
        borderColor: selected ? "var(--c-text)" : "var(--c-border)",
        background: selected ? "var(--c-text)" : "var(--c-bg)",
        color: selected ? "var(--c-bg)" : "var(--c-text)",
        borderRadius: "calc(var(--r-card) * 0.6)",
      }}
      data-plan={plan.id}
    >
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{plan.name}</span>
        {plan.note ? (
          <span className="mt-0.5 block text-xs" style={{ opacity: 0.75 }}>
            {plan.note}
          </span>
        ) : null}
      </span>
      <span className="shrink-0 text-sm font-semibold whitespace-nowrap">{formatPlanPrice(plan, term)}</span>
    </button>
  );
}

function PlanPicker({ offering, context }: Pick<OfferingDetailProps, "offering" | "context">) {
  const plans = offering.plans;
  const [selectedId, setSelectedId] = useState<string | null>(plans[0]?.id ?? null);
  const selected = plans.find((plan) => plan.id === selectedId) ?? null;
  const intentLabel = offering.action === "book" ? "Book" : "Inquire";

  return (
    <aside
      className="flex flex-col gap-5 border p-6 @min-[56rem]:sticky @min-[56rem]:top-20"
      style={{ background: "var(--c-surface)", borderColor: "var(--c-border)", borderRadius: "var(--r-card)" }}
      aria-label="Plans"
    >
      {plans.length > 0 ? (
        <>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--c-muted)" }}>
              Choose a plan
            </p>
            <p className="mt-1 text-2xl font-semibold" style={{ fontFamily: "var(--f-heading)" }}>
              {selected ? formatPlanPrice(selected, offering.term) : offeringPriceLabel(offering)}
            </p>
          </div>
          <div className="flex flex-col gap-2" role="group" aria-label="Plans">
            {plans.map((plan) => (
              <PlanOption
                key={plan.id}
                plan={plan}
                term={offering.term}
                selected={plan.id === selectedId}
                onSelect={() => setSelectedId(plan.id)}
              />
            ))}
          </div>
        </>
      ) : (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--c-muted)" }}>
            Price
          </p>
          <p className="mt-1 text-2xl font-semibold" style={{ fontFamily: "var(--f-heading)" }}>
            {offeringPriceLabel(offering)}
          </p>
        </div>
      )}

      <a
        href={context.bookingHref(offering.id, selected?.id)}
        className="inline-flex w-full items-center justify-center gap-2 px-6 py-3 text-sm font-semibold transition hover:opacity-90"
        style={{ background: "var(--c-primary)", color: "var(--c-primary-text)", borderRadius: "var(--r-card)" }}
        data-stub-checkout="true"
      >
        {selected ? `${intentLabel} · ${selected.name}` : intentLabel}
        <span aria-hidden>&rarr;</span>
      </a>
      <p className="text-center text-[11px]" style={{ color: "var(--c-muted)" }}>
        Choose an open time with {context.site.business.name}. The desk confirms the request.
      </p>
    </aside>
  );
}

export function OfferingDetail({ offering, context }: OfferingDetailProps) {
  const [summary, ...restOfSummary] = offering.summary.split(/\n{2,}/);
  const detail = [restOfSummary.join("\n\n"), offering.detail ?? ""].filter((part) => part.trim()).join("\n\n");
  const dates = offeringDateLabel(offering);
  const facts = [
    offering.code ? { label: "Offering code", value: offering.code } : null,
    offering.place ? { label: "Place", value: offering.place } : null,
    dates ? { label: "Dates", value: dates } : null,
    offering.term ? { label: "Billing", value: offeringTermLabels[offering.term] } : null,
  ].filter((fact): fact is { label: string; value: string } => fact !== null);
  const extra = [
    { label: "Type", value: offering.category?.trim() || offeringKindLabels[offering.kind] },
    offering.format ? { label: "Format", value: offering.format } : null,
    offering.durationMinutes ? { label: "Duration", value: `${offering.durationMinutes} min` } : null,
  ].filter((fact): fact is { label: string; value: string } => fact !== null);
  const home = context.site.pages.find((page) => page.isHome);

  return (
    <section className="@container" data-offering-detail={offering.id}>
      <div className="mx-auto max-w-6xl px-6 pt-8 pb-16 md:pb-20">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs" style={{ color: "var(--c-muted)" }}>
          <a href={context.basePath} className="hover:underline">
            {home?.title ?? "Home"}
          </a>
          <span aria-hidden>/</span>
          <span>Offerings</span>
          <span aria-hidden>/</span>
          <span style={{ color: "var(--c-text)" }}>{offering.title}</span>
        </nav>

        <div className="grid grid-cols-1 gap-10 @min-[56rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @min-[56rem]:gap-14">
          <div className="flex flex-col gap-6">
            <Gallery offering={offering} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider"
                  style={{ background: "color-mix(in srgb, var(--c-accent) 22%, transparent)" }}
                >
                  {offering.category?.trim() || offeringKindLabels[offering.kind]}
                </span>
                {offering.badge ? (
                  <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--c-primary)" }}>
                    {offering.badge}
                  </span>
                ) : null}
              </div>
              <h1
                className="mt-3 leading-tight font-semibold tracking-tight text-balance"
                style={{ fontFamily: "var(--f-heading)", fontSize: headingSizes.lg }}
              >
                {offering.title}
              </h1>
              <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--c-muted)" }}>
                {summary}
              </p>
              {facts.length > 0 ? (
                <dl className="mt-5 grid grid-cols-1 divide-y border-y @min-[36rem]:grid-cols-2 @min-[36rem]:divide-y-0" style={{ borderColor: "var(--c-border)" }}>
                  {facts.map((fact) => (
                    <Fact key={fact.label} label={fact.label} value={fact.value} />
                  ))}
                </dl>
              ) : null}
            </div>
          </div>

          <div>
            <PlanPicker offering={offering} context={context} />
          </div>
        </div>

        <div className="mt-14 border-t pt-10" style={{ borderColor: "var(--c-border)" }}>
          <h2 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "var(--f-heading)" }}>
            About this offering
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-10 @min-[56rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div>
              {detail ? (
                detail
                  .split(/\n{2,}/)
                  .map((paragraph) => paragraph.trim())
                  .filter(Boolean)
                  .map((paragraph, index) => (
                    <p key={index} className={`text-base leading-relaxed ${index > 0 ? "mt-4" : ""}`}>
                      {paragraph}
                    </p>
                  ))
              ) : null}
              {offering.bullets.length > 0 ? (
                <>
                  <h3 className="mt-8 text-sm font-semibold uppercase tracking-wider" style={{ color: "var(--c-muted)" }}>
                    What's included
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm">
                    {offering.bullets.map((bullet) => (
                      <li key={bullet} className="flex gap-2">
                        <span aria-hidden style={{ color: "var(--c-accent)" }}>
                          +
                        </span>
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
            <dl className="divide-y border-y self-start" style={{ borderColor: "var(--c-border)" }}>
              {extra.map((fact) => (
                <Fact key={fact.label} label={fact.label} value={fact.value} />
              ))}
              {offering.plans.length > 0 ? (
                <Fact label="Plans" value={`${offering.plans.length} available`} />
              ) : null}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
