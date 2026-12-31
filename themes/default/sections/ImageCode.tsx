import { useState } from "react";
import type { SectionProps } from "../../types";
import { Container, SectionMedia, SectionShell, SectionTitle } from "../../parts";
import { bodyStyle } from "../../style";

/**
 * Shows an optional image/video and a pasted snippet as text. The code is a
 * React text child, so markup in the string is escaped and never executed.
 */
export function ImageCode({ section, tokens }: SectionProps) {
  const [copied, setCopied] = useState(false);

  if (section.type !== "imageCode") return null;
  const block = section;
  const copyLabel = block.copyLabel?.trim() || "Copy code";
  const hasCode = block.code.length > 0;
  const heading = block.heading?.trim() ?? "";

  async function handleCopy() {
    if (!block.code) return;
    try {
      await navigator.clipboard.writeText(block.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (!heading && !block.media && !hasCode) return null;

  return (
    <SectionShell id={block.id} section={block}>
      <Container>
        {heading ? <SectionTitle heading={heading} section={block} tokens={tokens} /> : null}

        <div className={block.media && (heading || hasCode) ? "grid gap-10 md:grid-cols-2 md:items-start md:gap-14" : ""}>
          {block.media ? (
            <SectionMedia
              media={block.media}
              focus="media"
              className="max-h-[34rem] w-full object-cover"
              style={{ borderRadius: "calc(var(--r-card) * 1.2)" }}
            />
          ) : null}

          {hasCode ? (
            <div
              className="overflow-hidden"
              style={{
                background: "var(--c-surface)",
                border: "1px solid var(--c-border)",
                borderRadius: "var(--r-card)",
              }}
            >
              <div
                className="flex items-center justify-end gap-3 border-b px-4 py-3"
                style={{ borderColor: "var(--c-border)" }}
              >
                <button
                  type="button"
                  onClick={handleCopy}
                  data-focus="copyLabel"
                  className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold transition hover:opacity-90"
                  style={{
                    background: "var(--c-primary)",
                    color: "var(--c-primary-text)",
                    borderRadius: "var(--r-card)",
                  }}
                >
                  {copied ? "Copied" : copyLabel}
                </button>
              </div>
              {/* Text child only: React escapes `<`, `>`, and `&`. Never HTML. */}
              <pre
                data-focus="code"
                className="overflow-x-auto p-4 text-sm leading-relaxed whitespace-pre-wrap break-words"
                style={{
                  ...bodyStyle(block),
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                  margin: 0,
                }}
              >
                <code>{block.code}</code>
              </pre>
            </div>
          ) : null}
        </div>
      </Container>
    </SectionShell>
  );
}
