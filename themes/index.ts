import { defaultTheme } from "./default";
import { clinicTheme } from "./clinic";
import type { ThemeDefinition } from "./types";

export const themes: Record<string, ThemeDefinition> = {
  [defaultTheme.id]: defaultTheme,
  [clinicTheme.id]: clinicTheme,
};

export const themeList: ThemeDefinition[] = Object.values(themes);

export const fallbackTheme = defaultTheme;

export function getTheme(id: string | undefined): ThemeDefinition {
  if (!id) return fallbackTheme;
  return themes[id] ?? fallbackTheme;
}

export { resolveTokens, themeCssVars } from "./types";
export type { RenderMode, SectionProps, ThemeDefinition } from "./types";
