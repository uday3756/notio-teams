import { offeringCategory, type Offering } from "@shared/schema";
import type { SectionProps } from "../../types";
import { Container, SectionShell, SectionTitle } from "../../parts";
import { OfferingCard, OfferingRow } from "./Offerings";

const columnClasses = {
  1: "grid-cols-1",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
} as const;

/** Offerings grouped by `offering.category`, falling back to the humanised kind. */
export function groupOfferings(offerings: Offering[], only: string[]): Array<{ category: string; items: Offering[] }> {
  const groups = new Map<string, Offering[]>();
  for (const offering of offerings) {
    const key = offeringCategory(offering);
    groups.set(key, [...(groups.get(key) ?? []), offering]);
  }

  const keys = only.length > 0 ? only : [...groups.keys()];
  return keys
    .map((category) => ({ category, items: groups.get(category) ?? [] }))
    .filter((group) => group.items.length > 0);
}

export function Category({ section, site, tokens, context }: SectionProps) {
  if (section.type !== "category") return null;
  const block = section;
  const groups = groupOfferings(site.offerings, block.categories);

  return (
    <SectionShell id={block.id} section={block}>
      <Container>
        <SectionTitle heading={block.heading} subheading={block.subheading} section={block} tokens={tokens} />

        {groups.length === 0 ? (
          <p
            className="border border-dashed p-10 text-center text-sm"
            style={{ borderColor: "var(--c-border)", borderRadius: "var(--r-card)", color: "var(--c-muted)" }}
          >
            {block.emptyNote}
          </p>
        ) : (
          <div className="space-y-12">
            {groups.map((group) => (
              <div key={group.category}>
                <div className="mb-5 flex items-center gap-3">
                  <h3 className="text-xl font-semibold" style={{ fontFamily: "var(--f-heading)" }}>
                    {group.category}
                  </h3>
                  <span className="h-px flex-1" style={{ background: "var(--c-border)" }} />
                  <span className="text-xs" style={{ color: "var(--c-muted)" }}>
                    {group.items.length}
                  </span>
                </div>
                <div className={`grid gap-5 ${columnClasses[block.columns]}`}>
                  {group.items.map((offering) =>
                    block.columns === 1 ? (
                      <OfferingRow
                        key={offering.id}
                        offering={offering}
                        context={context}
                        showPrice={block.showPrice}
                      />
                    ) : (
                      <OfferingCard
                        key={offering.id}
                        offering={offering}
                        context={context}
                        showPrice={block.showPrice}
                        compact
                      />
                    ),
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Container>
    </SectionShell>
  );
}
