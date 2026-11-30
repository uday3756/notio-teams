import type { SiteConfig } from "@shared/schema";
import { getTheme, resolveTokens, themeCssVars, type RenderMode } from "@themes/index";

/**
 * Renders a `SiteConfig` with its theme. Section order comes from `site.layout`,
 * so a theme exposes layout defaults and each owner can reorder independently.
 */
export function SiteRenderer({ site, mode }: { site: SiteConfig; mode: RenderMode }) {
  const theme = getTheme(site.theme.id);
  const tokens = resolveTokens(theme.tokens, site.theme.overrides);
  const layout = site.layout.length > 0 ? site.layout : theme.layout;

  return (
    <div
      style={{
        ...themeCssVars(tokens),
        background: "var(--c-bg)",
        color: "var(--c-text)",
        fontFamily: "var(--f-body)",
      }}
      className="min-h-screen antialiased"
      data-theme={theme.id}
      data-mode={mode}
    >
      {layout.map((key) => {
        const Section = theme.sections[key];
        if (!Section) return null;
        return <Section key={key} site={site} tokens={tokens} mode={mode} />;
      })}
    </div>
  );
}
