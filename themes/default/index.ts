import { defaultTokens } from "./tokens";
import { About } from "./sections/About";
import { Cta } from "./sections/Cta";
import { Footer } from "./sections/Footer";
import { Hero } from "./sections/Hero";
import { Offerings } from "./sections/Offerings";
import type { ThemeDefinition } from "../types";

export const defaultTheme: ThemeDefinition = {
  id: "default",
  name: "Default — warm studio",
  description: "Editorial serif headings on a warm paper background. Works for coaching and tutoring.",
  tokens: defaultTokens,
  layout: ["hero", "about", "offerings", "cta", "footer"],
  sections: {
    hero: Hero,
    about: About,
    offerings: Offerings,
    cta: Cta,
    footer: Footer,
  },
};
