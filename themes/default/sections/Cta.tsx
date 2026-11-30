import type { SectionProps } from "../../types";
import { Container, LinkButton, SectionMedia, SectionShell } from "../../parts";
import { bodyStyle, headingStyle, overlayBackground, overlayTextColor } from "../../style";

export function Cta({ section, tokens, context }: SectionProps) {
  if (section.type !== "cta") return null;
  const block = section;
  const onMedia = Boolean(block.media);
  const dark = onMedia;

  const textColor = dark ? overlayTextColor("dark") : "var(--c-text)";
  const mutedColor = dark ? "color-mix(in srgb, var(--c-bg) 84%, transparent)" : "var(--c-muted)";

  const content = (
    <div className="grid gap-8 md:grid-cols-[1.2fr_0.8fr] md:items-center">
      <div>
        <h2 className="text-3xl leading-tight font-semibold tracking-tight text-balance" style={headingStyle(block, tokens)}>
          {block.heading}
        </h2>
        {block.body ? (
          <p className="mt-4 max-w-lg text-base leading-relaxed" style={{ ...bodyStyle(block), color: mutedColor }}>
            {block.body}
          </p>
        ) : null}
        {block.note ? (
          <p className="mt-6 text-xs uppercase tracking-wider" style={{ color: mutedColor }}>
            {block.note}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        <LinkButton target={block.primaryButton} context={context} tokens={tokens} invert={dark} fullWidth />
        <LinkButton
          target={block.secondaryButton}
          context={context}
          tokens={tokens}
          variant="ghost"
          invert={dark}
          fullWidth
        />
        {context.site.business.contactEmail ? (
          <p className="text-center text-xs" style={{ color: mutedColor }}>
            or email{" "}
            <a className="underline underline-offset-2" href={`mailto:${context.site.business.contactEmail}`}>
              {context.site.business.contactEmail}
            </a>
          </p>
        ) : null}
      </div>
    </div>
  );

  if (block.layout === "banner") {
    return (
      <SectionShell id={block.id}>
        <div className="relative isolate overflow-hidden" style={{ background: "var(--c-primary)", color: "var(--c-primary-text)" }}>
          {block.media ? (
            <>
              <SectionMedia media={block.media} className="absolute inset-0 h-full w-full object-cover" />
              <div aria-hidden className="absolute inset-0" style={{ background: overlayBackground("dark") }} />
            </>
          ) : null}
          <div className="relative mx-auto max-w-6xl px-6 py-14 md:py-16" style={{ color: textColor }}>
            {content}
          </div>
        </div>
      </SectionShell>
    );
  }

  return (
    <SectionShell id={block.id}>
      <Container>
        <div
          className="relative isolate overflow-hidden p-8 md:p-12"
          style={{
            background: block.media ? "var(--c-surface)" : "var(--c-surface)",
            borderRadius: "calc(var(--r-card) * 1.2)",
            border: "1px solid var(--c-border)",
          }}
        >
          {block.media ? (
            <>
              <SectionMedia media={block.media} className="absolute inset-0 h-full w-full object-cover" />
              <div aria-hidden className="absolute inset-0" style={{ background: overlayBackground("dark") }} />
            </>
          ) : null}
          <div className="relative" style={{ color: textColor }}>
            {content}
          </div>
        </div>
      </Container>
    </SectionShell>
  );
}
