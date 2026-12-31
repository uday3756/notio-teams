import type { SectionProps } from "../../types";
import { BulletList, Container, LinkButton, Prose, SectionMedia, SectionShell, SectionTitle } from "../../parts";
import { headingStyle } from "../../style";

const gapClasses = {
  sm: "gap-4",
  md: "gap-6",
  lg: "gap-10",
} as const;

export function Columns({ section, tokens, context }: SectionProps) {
  if (section.type !== "columns") return null;
  const block = section;
  const count = block.columns.length;
  const gridClass = count === 1 ? "grid-cols-1" : count === 2 ? "md:grid-cols-2" : "md:grid-cols-3";

  return (
    <SectionShell id={block.id} section={block}>
      <Container>
        <SectionTitle heading={block.heading} subheading={block.subheading} section={block} tokens={tokens} />
        <div className={`grid grid-cols-1 ${gridClass} ${gapClasses[block.gap]}`}>
          {block.columns.map((column) => (
            <div
              key={column.id}
              data-part={column.id}
              className="flex flex-col overflow-hidden"
              style={{
                background: "var(--c-surface)",
                border: "1px solid var(--c-border)",
                borderRadius: "var(--r-card)",
              }}
            >
              {column.media ? (
                <SectionMedia media={column.media} focus="media" className="aspect-16/10 w-full object-cover" />
              ) : null}
              <div className="flex flex-1 flex-col p-6">
                {column.heading ? (
                  <h3 data-field="heading" className="text-lg font-semibold" style={headingStyle(block, tokens)}>
                    {column.heading}
                  </h3>
                ) : null}
                <Prose text={column.body} section={block} className="mt-2" style={{ color: "var(--c-muted)", fontSize: "0.875rem" }} />
                <BulletList bullets={column.bullets} section={block} columns={1} />
                {column.button ? (
                  <div className="mt-6 pt-2">
                    <LinkButton target={column.button} context={context} tokens={tokens} variant="link" field="button" />
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </Container>
    </SectionShell>
  );
}
