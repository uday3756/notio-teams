import type { SectionProps } from "../../types";
import { Container, SectionMedia, SectionShell, SectionTitle } from "../../parts";
import { bodyStyle } from "../../style";

export function Timeline({ section, tokens }: SectionProps) {
  if (section.type !== "timeline") return null;
  const block = section;
  const sessions = block.variant === "sessions";

  return (
    <SectionShell id={block.id} section={block}>
      <Container>
        <SectionTitle heading={block.heading} subheading={block.subheading} section={block} tokens={tokens} />

        <ol className="relative">
          <span
            aria-hidden
            className="absolute top-0 bottom-0 left-[15px] w-px"
            style={{ background: "var(--c-border)" }}
          />
          {block.items.map((item, index) => (
            <li key={item.id} data-part={item.id} className="relative flex gap-5 pb-10 last:pb-0">
              <div className="relative z-10 flex flex-col items-center">
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center text-xs font-semibold"
                  style={{
                    background: "var(--c-primary)",
                    color: "var(--c-primary-text)",
                    borderRadius: "999px",
                  }}
                >
                  {index + 1}
                </span>
              </div>

              <div className={`flex-1 ${sessions ? "md:flex md:items-start md:gap-8" : ""}`}>
                {item.date ? (
                  <p
                    data-field="date"
                    className={`text-xs font-semibold uppercase tracking-wider ${sessions ? "md:w-32 md:shrink-0 md:pt-1" : "mb-1"}`}
                    style={{ color: "var(--c-primary)" }}
                  >
                    {item.date}
                  </p>
                ) : null}

                <div className="flex-1">
                  <div className={item.media ? "flex flex-col gap-4 sm:flex-row sm:items-start" : ""}>
                    {item.media ? (
                      <SectionMedia
                        media={item.media}
                        focus="media"
                        className="h-28 w-full shrink-0 object-cover sm:w-40"
                        style={{ borderRadius: "var(--r-card)" }}
                      />
                    ) : null}
                    <div>
                      <h3 data-field="title" className="text-lg font-semibold" style={{ fontFamily: "var(--f-heading)" }}>
                        {item.title}
                      </h3>
                      {item.description ? (
                        <p
                          data-field="description"
                          className="mt-1.5 text-sm leading-relaxed"
                          style={{ ...bodyStyle(block), color: "var(--c-muted)" }}
                        >
                          {item.description}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </SectionShell>
  );
}
