import type { SectionProps } from "../types";
import {
  defaultSections,
  defaultTheme,
} from "../default";
import { clinicTokens } from "./tokens";
import { Hero, Offerings } from "./sections";

/**
 * Second theme. Demonstrates that a theme only has to own the sections it wants
 * to restyle — anything it omits falls back to the default theme's section.
 */
export const clinicTheme = {
  id: "clinic",
  name: "Clinic — calm blue",
  description: "Sans-serif, list-forward offerings and a credential-led hero for clinical practices.",
  tokens: clinicTokens,
  sections: {
    ...defaultSections,
    hero: Hero,
    offerings: Offerings,
  } satisfies Record<SectionProps["section"]["type"], React.ComponentType<SectionProps>>,
} satisfies typeof defaultTheme;
