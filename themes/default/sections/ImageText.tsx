import type { SectionProps } from "../../types";
import { BulletList, Container, LinkButton, Prose, SectionMedia, SectionShell, SectionTitle } from "../../parts";
import { bodyStyle, headingStyle } from "../../style";

export function ImageText({ section, tokens, context }: SectionProps) {
  if (section.type !== "imageText") return null;
  const block = section;

  const text = (
    <div>
      <SectionTitle heading={block.heading} section={block} tokens={tokens} />
      <Prose text={block.body} section={block} style={{ color: "var(--c-muted)" }} />
      <BulletList bullets={block.bullets} section={block} />
      {block.signature ? (
        <p data-field="signature" className="mt-6 text-sm italic" style={{ ...bodyStyle(block), color: "var(--c-muted)" }}>
          {block.signature}
        </p>
      ) : null}
      {block.primaryButton ? (
        <div className="mt-8">
          <LinkButton target={block.primaryButton} context={context} tokens={tokens} field="primaryButton" />
        </div>
      ) : null}
    </div>
  );

  const media = block.media ? (
    <SectionMedia
      media={block.media}
      focus="media"
      className="h-full max-h-[34rem] w-full object-cover"
      style={{ borderRadius: "calc(var(--r-card) * 1.2)" }}
    />
  ) : (
    <div
      data-focus="media"
      className="flex h-full min-h-[16rem] items-end p-8"
      style={{
        background: "var(--c-surface)",
        border: "1px solid var(--c-border)",
        borderRadius: "calc(var(--r-card) * 1.2)",
      }}
    >
      <p className="text-2xl leading-snug font-medium" style={headingStyle(block, tokens)}>
        {context.site.business.tagline || context.site.business.name}
      </p>
    </div>
  );

  return (
    <SectionShell id={block.id} section={block}>
      <Container>
        <div className="grid gap-10 md:grid-cols-2 md:items-center md:gap-14">
          <div className={block.imagePosition === "right" ? "md:order-2" : ""}>{media}</div>
          <div className={block.imagePosition === "right" ? "md:order-1" : ""}>{text}</div>
        </div>
      </Container>
    </SectionShell>
  );
}
