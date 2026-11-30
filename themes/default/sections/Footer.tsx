import type { SectionProps } from "../../types";

export function Footer({ site }: SectionProps) {
  const footer = site.sections.footer;
  const year = new Date().getFullYear();

  return (
    <footer>
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 text-sm md:flex-row md:items-start md:justify-between">
        <div className="space-y-1">
          <p className="font-semibold" style={{ fontFamily: "var(--f-heading)" }}>
            {site.business.name}
          </p>
          {footer.note ? (
            <p style={{ color: "var(--c-muted)" }}>{footer.note}</p>
          ) : null}
          {footer.showContact ? (
            <p style={{ color: "var(--c-muted)" }}>
              {[site.business.location, site.business.contactPhone, site.business.contactEmail]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-4 md:items-end">
          {footer.links.length > 0 ? (
            <nav className="flex flex-wrap gap-x-5 gap-y-2">
              {footer.links.map((link) => (
                <a key={`${link.label}-${link.href}`} href={link.href} className="hover:underline" style={{ color: "var(--c-muted)" }}>
                  {link.label}
                </a>
              ))}
            </nav>
          ) : null}
          <p className="text-xs" style={{ color: "var(--c-muted)" }}>
            &copy; {year} {site.business.name}. Powered by Notio Teams.
          </p>
        </div>
      </div>
    </footer>
  );
}
