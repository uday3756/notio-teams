import type { SectionType } from "@shared/schema";
import type { SectionProps, ThemeDefinition } from "../types";
import { Hero } from "./sections/Hero";
import { Offerings } from "./sections/Offerings";
import { Category } from "./sections/Category";
import { Timeline } from "./sections/Timeline";
import { Cta } from "./sections/Cta";
import { Columns } from "./sections/Columns";
import { ImageText } from "./sections/ImageText";
import { Contact } from "./sections/Contact";
import { ImageCode } from "./sections/ImageCode";
import { defaultTokens } from "./tokens";
import { OfferingDetail } from "./OfferingDetail";

export const defaultSections: Record<SectionType, React.ComponentType<SectionProps>> = {
  hero: Hero,
  offerings: Offerings,
  category: Category,
  timeline: Timeline,
  cta: Cta,
  columns: Columns,
  imageText: ImageText,
  contact: Contact,
  imageCode: ImageCode,
};

export const defaultTheme: ThemeDefinition = {
  id: "default",
  name: "Default — warm studio",
  description: "Editorial serif headings on a warm paper background. Works for coaching and tutoring.",
  tokens: defaultTokens,
  sections: defaultSections,
  offeringDetail: OfferingDetail,
};
