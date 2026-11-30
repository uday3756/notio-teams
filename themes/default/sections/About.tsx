import type { SectionProps } from "../../types";

export function About({ site }: SectionProps) {
  const about = site.sections.about;
  if (about.body.length === 0 && about.bullets.length === 0) return null;

  return (
    <section className="border-b" style={{ borderColor: "var(--c-border)" }}>
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 md:grid-cols-[0.9fr_1.1fr] md:py-20">
        <div>
          <h2
            className="text-3xl leading-tight font-semibold tracking-tight text-balance md:text-4xl"
            style={{ fontFamily: "var(--f-heading)" }}
          >
            {about.heading}
          </h2>
          {about.signature ? (
            <p className="mt-6 text-sm italic" style={{ color: "var(--c-muted)" }}>
              {about.signature}
            </p>
          ) : null}
        </div>

        <div className="space-y-5 text-base leading-relaxed">
          {about.body.map((paragraph) => (
            <p key={paragraph.slice(0, 40)} style={{ color: "var(--c-muted)" }}>
              {paragraph}
            </p>
          ))}
          {about.bullets.length > 0 ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {about.bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="border p-4 text-sm"
                  style={{
                    borderColor: "var(--c-border)",
                    borderRadius: "var(--r-card)",
                    background: "var(--c-surface)",
                  }}
                >
                  {bullet}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}
