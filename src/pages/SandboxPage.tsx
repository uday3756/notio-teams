import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Offering, SiteConfig, ThemeOverrides } from "@shared/schema";
import { SiteRenderer } from "../components/SiteRenderer";
import { themeList } from "@themes/index";
import { publishSite } from "../lib/publish";
import { useDraft } from "../lib/useDraft";

type Tab = "content" | "offerings" | "theme";

const tabs: { id: Tab; label: string }[] = [
  { id: "content", label: "Content" },
  { id: "offerings", label: "Offerings" },
  { id: "theme", label: "Theme" },
];

function Field({
  label,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}) {
  const shared =
    "w-full rounded-lg border border-[#ded7cb] bg-white px-3 py-2 text-sm outline-none focus:border-[#1f5f52] focus:ring-2 focus:ring-[#1f5f52]/15";
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6b655c]">
        {label}
      </span>
      {multiline ? (
        <textarea rows={3} className={shared} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className={shared} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}

export function SandboxPage() {
  const { ownerSlug } = useParams();
  const { site, error, saving, savedAt, save } = useDraft(ownerSlug);
  const [tab, setTab] = useState<Tab>("content");
  const [preview, setPreview] = useState<SiteConfig | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishMsg, setPublishMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const working = preview ?? site;
  const dirty = useMemo(() => {
    if (!preview || !site) return false;
    return JSON.stringify(preview) !== JSON.stringify(site);
  }, [preview, site]);

  function update(mutator: (draft: SiteConfig) => SiteConfig) {
    if (!working) return;
    setPreview(mutator(structuredClone(working)));
  }

  async function handlePublish() {
    if (!working) return;
    setPublishing(true);
    setPublishMsg(null);
    try {
      if (dirty) await save(working);
      const result = await publishSite(working.ownerSlug);
      setPublishMsg({
        kind: "ok",
        text: `Published at ${new Date(result.publishedAt).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Kolkata",
        })} IST → ${result.publicPath}`,
      });
    } catch (err) {
      setPublishMsg({ kind: "err", text: err instanceof Error ? err.message : "Publish failed" });
    } finally {
      setPublishing(false);
    }
  }

  if (error && !site) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f4f1ec] px-6 text-center">
        <div>
          <h1 className="font-serif text-2xl font-semibold">Cannot open this sandbox</h1>
          <p className="mt-2 text-sm text-[#6b655c]">{error}</p>
          <Link to="/sandbox" className="mt-6 inline-block rounded-lg border border-[#ded7cb] px-4 py-2 text-sm">
            Back to drafts
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f1ec] text-[#1c1a17]">
      <header className="sticky top-0 z-20 border-b border-[#ded7cb] bg-[#f7f4ef]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-3 px-4 py-3">
          <Link to="/sandbox" className="text-sm font-semibold text-[#6b655c] hover:text-[#1c1a17]">
            &larr; Drafts
          </Link>
          <div className="min-w-0">
            <p className="truncate font-serif text-lg font-semibold">{working?.business.name ?? ownerSlug}</p>
            <p className="font-mono text-[11px] text-[#6b655c]">/sandbox/{ownerSlug}</p>
          </div>

          <span className="ml-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-800">
            Sandbox
          </span>

          <div className="ml-auto flex items-center gap-2">
            {savedAt ? <span className="hidden text-xs text-[#6b655c] sm:inline">Saved</span> : null}
            {dirty ? (
              <button
                type="button"
                onClick={() => working && save(working)}
                disabled={saving}
                className="rounded-lg border border-[#ded7cb] bg-white px-3 py-2 text-sm font-medium disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save draft"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing || saving || !working}
              className="rounded-lg bg-[#1f5f52] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {publishing ? "Publishing…" : "Publish"}
            </button>
            <Link
              to={`/s/${ownerSlug}`}
              className="rounded-lg border border-[#ded7cb] bg-white px-3 py-2 text-sm font-medium"
            >
              Live site
            </Link>
          </div>
        </div>
        {publishMsg ? (
          <p
            className={`px-4 pb-2 text-xs ${
              publishMsg.kind === "ok" ? "text-emerald-700" : "text-red-700"
            }`}
          >
            {publishMsg.text}
          </p>
        ) : null}
      </header>

      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 p-4 lg:flex-row">
        <aside className="w-full shrink-0 rounded-2xl border border-[#ded7cb] bg-white lg:max-h-[calc(100vh-7rem)] lg:w-[380px] lg:overflow-y-auto">
          <div className="flex border-b border-[#ded7cb]">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex-1 px-3 py-2.5 text-sm font-medium ${
                  tab === t.id ? "border-b-2 border-[#1f5f52] text-[#1f5f52]" : "text-[#6b655c]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {!working ? (
            <p className="p-6 text-sm text-[#6b655c]">Loading draft…</p>
          ) : (
            <div className="space-y-4 p-4">
              {tab === "content" ? (
                <>
                  <Field
                    label="Business name"
                    value={working.business.name}
                    onChange={(v) => update((d) => ({ ...d, business: { ...d.business, name: v } }))}
                  />
                  <Field
                    label="Hero headline"
                    multiline
                    value={working.sections.hero.headline}
                    onChange={(v) =>
                      update((d) => ({ ...d, sections: { ...d.sections, hero: { ...d.sections.hero, headline: v } } }))
                    }
                  />
                  <Field
                    label="Hero subheadline"
                    multiline
                    value={working.sections.hero.subheadline}
                    onChange={(v) =>
                      update((d) => ({
                        ...d,
                        sections: { ...d.sections, hero: { ...d.sections.hero, subheadline: v } },
                      }))
                    }
                  />
                  <Field
                    label="About heading"
                    value={working.sections.about.heading}
                    onChange={(v) =>
                      update((d) => ({ ...d, sections: { ...d.sections, about: { ...d.sections.about, heading: v } } }))
                    }
                  />
                  <Field
                    label="About paragraph"
                    multiline
                    value={working.sections.about.body[0] ?? ""}
                    onChange={(v) =>
                      update((d) => {
                        const body = [...d.sections.about.body];
                        body[0] = v;
                        return { ...d, sections: { ...d.sections, about: { ...d.sections.about, body } } };
                      })
                    }
                  />
                  <Field
                    label="CTA heading"
                    value={working.sections.cta.heading}
                    onChange={(v) =>
                      update((d) => ({ ...d, sections: { ...d.sections, cta: { ...d.sections.cta, heading: v } } }))
                    }
                  />
                  <Field
                    label="Contact email"
                    value={working.business.contactEmail}
                    onChange={(v) =>
                      update((d) => ({
                        ...d,
                        business: { ...d.business, contactEmail: v },
                        sections: {
                          ...d.sections,
                          cta: {
                            ...d.sections.cta,
                            primaryCta: {
                              ...d.sections.cta.primaryCta,
                              href: `mailto:${v}?subject=Book%20%2F%20inquire`,
                            },
                          },
                        },
                      }))
                    }
                  />
                </>
              ) : null}

              {tab === "offerings" ? (
                <div className="space-y-3">
                  <p className="text-xs text-[#6b655c]">
                    These mirror the owner's Front Desk offerings. Toggle what shows on the public page.
                  </p>
                  {working.offerings.map((offering, index) => (
                    <div key={offering.id} className="rounded-xl border border-[#ded7cb] p-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold">{offering.title}</p>
                        <label className="flex items-center gap-1.5 text-[11px] text-[#6b655c]">
                          <input
                            type="checkbox"
                            checked={working.sections.offerings.showKinds.length === 0 || working.sections.offerings.showKinds.includes(offering.kind)}
                            onChange={(e) =>
                              update((d) => {
                                const all = d.offerings.map((o) => o.kind);
                                const current =
                                  d.sections.offerings.showKinds.length === 0 ? all : d.sections.offerings.showKinds;
                                const next = e.target.checked
                                  ? [...new Set([...current, offering.kind])]
                                  : current.filter((k) => k !== offering.kind);
                                return {
                                  ...d,
                                  sections: {
                                    ...d.sections,
                                    offerings: { ...d.sections.offerings, showKinds: next },
                                  },
                                };
                              })
                            }
                          />
                          show
                        </label>
                      </div>
                      <Field
                        label="Title"
                        value={offering.title}
                        onChange={(v) =>
                          update((d) => {
                            const offerings = [...d.offerings];
                            offerings[index] = { ...offerings[index], title: v } as Offering;
                            return { ...d, offerings };
                          })
                        }
                      />
                      <div className="mt-2">
                        <Field
                          label="Summary"
                          multiline
                          value={offering.summary}
                          onChange={(v) =>
                            update((d) => {
                              const offerings = [...d.offerings];
                              offerings[index] = { ...offerings[index], summary: v } as Offering;
                              return { ...d, offerings };
                            })
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              {tab === "theme" ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6b655c]">
                      Theme
                    </span>
                    {themeList.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => update((d) => ({ ...d, theme: { ...d.theme, id: t.id } }))}
                        className={`w-full rounded-xl border p-3 text-left ${
                          working.theme.id === t.id
                            ? "border-[#1f5f52] bg-[#1f5f52]/5"
                            : "border-[#ded7cb] hover:bg-black/[0.02]"
                        }`}
                      >
                        <p className="text-sm font-semibold">{t.name}</p>
                        <p className="mt-0.5 text-xs text-[#6b655c]">{t.description}</p>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {(["primary", "accent", "background", "text"] as const).map((key) => (
                      <label key={key} className="block">
                        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6b655c]">
                          {key}
                        </span>
                        <input
                          type="color"
                          className="h-9 w-full cursor-pointer rounded-lg border border-[#ded7cb] bg-white"
                          value={
                            working.theme.overrides?.colors?.[key] ??
                            themeList.find((t) => t.id === working.theme.id)?.tokens.colors[key] ??
                            "#000000"
                          }
                          onChange={(e) =>
                            update((d) => {
                              const overrides: ThemeOverrides = {
                                colors: { ...(d.theme.overrides?.colors ?? {}) },
                                fonts: { ...(d.theme.overrides?.fonts ?? {}) },
                                radius: d.theme.overrides?.radius ?? "",
                              };
                              overrides.colors = { ...overrides.colors, [key]: e.target.value };
                              return { ...d, theme: { ...d.theme, overrides } };
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => update((d) => ({ ...d, theme: { ...d.theme, overrides: {} } }))}
                    className="w-full rounded-lg border border-[#ded7cb] px-3 py-2 text-sm"
                  >
                    Reset overrides
                  </button>
                </div>
              ) : null}

              {error ? <p className="text-xs text-red-700">{error}</p> : null}
            </div>
          )}
        </aside>

        <section className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-[#ded7cb] bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-[#ded7cb] bg-[#f7f4ef] px-4 py-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#e5b4ab]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#e8d5a4]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#b6d2b8]" />
            <span className="ml-2 truncate font-mono text-[11px] text-[#6b655c]">
              sandbox preview · {working?.theme.id ?? "theme"} · draft
            </span>
          </div>
          <div className="max-h-[calc(100vh-9rem)] overflow-y-auto">
            {working ? <SiteRenderer site={working} mode="sandbox" /> : null}
          </div>
        </section>
      </div>
    </div>
  );
}
