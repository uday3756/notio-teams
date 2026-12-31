import { useId, useState, type FormEvent } from "react";
import type { ContactSectionData } from "@shared/schema";
import type { SectionProps } from "../../types";
import { Container, LinkButton, SectionMedia, SectionTitle } from "../../parts";
import { bodyStyle, sectionBackground } from "../../style";

type Status = "idle" | "sending" | "sent" | "error";

const fieldLabels = {
  name: "Your name",
  email: "Email",
  message: "Message",
} as const;

const fieldTypes = {
  name: "text",
  email: "email",
  message: "textarea",
} as const;

/** `?offering=…&plan=…` from the stub checkout becomes the opening line of the message. */
function requestedOfferingNote(site: SectionProps["site"]): string {
  if (typeof window === "undefined") return "";
  const params = new URLSearchParams(window.location.search);
  const offering = site.offerings.find((item) => item.id === params.get("offering"));
  if (!offering) return "";
  const plan = offering.plans.find((item) => item.id === params.get("plan"));
  const verb = params.get("intent") === "inquire" ? "I'd like to ask about" : "I'd like to book";
  return `${verb} ${offering.title}${plan ? ` (${plan.name})` : ""}.`;
}

function ContactForm({ block, site }: { block: ContactSectionData; site: SectionProps["site"] }) {
  const form = block.form;
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const formId = useId();
  const [requested] = useState(() => requestedOfferingNote(site));

  if (!form.enabled || form.fields.length === 0) return null;

  const recipient = block.details.email || site.business.contactEmail;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
    };

    if (form.submit.kind === "mailto") {
      const subject = encodeURIComponent(`Enquiry from ${values.name || "the website"}`);
      const body = encodeURIComponent(
        [values.name ? `Name: ${values.name}` : "", values.email ? `Email: ${values.email}` : "", "", values.message]
          .filter((line) => line !== "")
          .join("\n"),
      );
      window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
      setStatus("sent");
      return;
    }

    const endpoint = form.submit.endpoint;
    if (!endpoint) {
      setStatus("error");
      setError("This form has no endpoint configured.");
      return;
    }

    setStatus("sending");
    setError(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) throw new Error(`Form submission failed (${res.status})`);
      setStatus("sent");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Could not send the form");
    }
  }

  if (status === "sent") {
    return (
      <p
        className="border p-6 text-sm"
        style={{
          borderColor: "var(--c-border)",
          borderRadius: "var(--r-card)",
          background: "var(--c-surface)",
          color: "var(--c-text)",
        }}
        role="status"
      >
        {form.successMessage}
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {form.fields.map((field) => {
        const id = `${formId}-${field}`;
        const shared = {
          id,
          name: field,
          required: field !== "message",
          className: "w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:ring-2",
          style: {
            borderColor: "var(--c-border)",
            background: "var(--c-bg)",
            color: "var(--c-text)",
            borderRadius: "calc(var(--r-card) * 0.55)",
          } as const,
        };

        return (
          <label key={field} htmlFor={id} className="block">
            <span
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: "var(--c-muted)" }}
            >
              {fieldLabels[field]}
            </span>
            {fieldTypes[field] === "textarea" ? (
              <textarea {...shared} rows={4} defaultValue={requested} />
            ) : (
              <input {...shared} type={fieldTypes[field]} autoComplete={field === "email" ? "email" : "name"} />
            )}
          </label>
        );
      })}

      {error ? (
        <p className="text-xs" style={{ color: "#b91c1c" }} role="alert">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={status === "sending"}
        className="w-full px-6 py-3 text-sm font-semibold transition hover:opacity-90 disabled:opacity-60"
        style={{
          background: "var(--c-primary)",
          color: "var(--c-primary-text)",
          borderRadius: "var(--r-card)",
        }}
      >
        {status === "sending" ? "Sending…" : form.submitLabel}
      </button>

      {form.submit.kind === "mailto" && recipient ? (
        <p className="text-center text-[11px]" style={{ color: "var(--c-muted)" }}>
          Opens your mail app, addressed to {recipient}.
        </p>
      ) : null}
    </form>
  );
}

export function Contact({ section, site, tokens, context }: SectionProps) {
  if (section.type !== "contact") return null;
  const block = section;
  const details = block.details;

  const detailRows = [
    details.email ? { label: "Email", value: details.email, href: `mailto:${details.email}` } : null,
    details.phone ? { label: "Phone", value: details.phone, href: `tel:${details.phone.replace(/[^\d+]/g, "")}` } : null,
    details.address ? { label: "Address", value: details.address } : null,
  ].filter((row): row is { label: string; value: string; href?: string } => Boolean(row));

  return (
    <section
      id="contact"
      className="border-b"
      style={{ borderColor: "var(--c-border)", ...(sectionBackground(block) ? { background: sectionBackground(block) } : {}) }}
      data-section={block.id}
    >
      <Container>
        <SectionTitle heading={block.heading} subheading={block.description} subField="description" section={block} tokens={tokens} />

        <div className="grid gap-10 md:grid-cols-2 md:gap-14">
          <div>
            {block.media ? (
              <SectionMedia
                media={block.media}
                focus="media"
                className="mb-6 h-64 w-full object-cover md:h-80"
                style={{ borderRadius: "calc(var(--r-card) * 1.2)" }}
              />
            ) : null}

            {detailRows.length > 0 || details.hours.length > 0 ? (
              <dl className="space-y-4" data-focus="details">
                {detailRows.map((row) => (
                  <div key={row.label}>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--c-muted)" }}>
                      {row.label}
                    </dt>
                    <dd className="mt-0.5 text-sm" style={bodyStyle(block)}>
                      {row.href ? (
                        <a className="underline underline-offset-2" href={row.href}>
                          {row.value}
                        </a>
                      ) : (
                        row.value
                      )}
                    </dd>
                  </div>
                ))}
                {details.hours.length > 0 ? (
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--c-muted)" }}>
                      Hours
                    </dt>
                    {details.hours.map((line) => (
                      <dd key={line} className="mt-0.5 text-sm" style={bodyStyle(block)}>
                        {line}
                      </dd>
                    ))}
                  </div>
                ) : null}
              </dl>
            ) : null}

            {block.primaryButton ? (
              <div className="mt-8">
                <LinkButton target={block.primaryButton} context={context} tokens={tokens} field="primaryButton" />
              </div>
            ) : null}
          </div>

          <div
            data-focus="form"
            className="border p-6 md:p-8"
            style={{
              borderColor: "var(--c-border)",
              borderRadius: "calc(var(--r-card) * 1.2)",
              background: "var(--c-surface)",
            }}
          >
            <ContactForm block={block} site={site} />
          </div>
        </div>
      </Container>
    </section>
  );
}
