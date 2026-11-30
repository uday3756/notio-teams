import { About } from "../default/sections/About";
import { Cta } from "../default/sections/Cta";
import { Footer } from "../default/sections/Footer";
import { clinicTokens } from "./tokens";
import { Hero, Offerings } from "./sections";
import type { ThemeDefinition } from "../types";

/**
 * Second theme. Demonstrates that a theme only has to own the sections it wants
 * to restyle — anything it omits falls back to the default theme's section.
 */
export const clinicTheme: ThemeDefinition = {
  id: "clinic",
  name: "Clinic — calm blue",
  description: "Sans-serif, list-forward offerings and a credential-led hero for clinical practices.",
  tokens: clinicTokens,
  layout: ["hero", "offerings", "about", "cta", "footer"],
  sections: {
    hero: Hero,
    about: About,
    offerings: Offerings,
    cta: Cta,
    footer: Footer,
  },
};
