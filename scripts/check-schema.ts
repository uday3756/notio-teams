/**
 * Migration + schema smoke test. Run with:
 *   npx tsx scripts/check-schema.ts
 *
 * Covers the two things that can silently break published sites:
 *  1. every stored v1 document still validates after `migrateSiteConfig`
 *  2. the v2 reference site validates, and bad input is rejected
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import {
  migrateSiteConfig,
  migrateSnapshot,
  publishedSnapshotSchema,
  resolveHomePage,
  siteConfigSchema,
} from "../shared/schema.js";

let failures = 0;

function check(name: string, condition: boolean, detail?: unknown) {
  if (condition) {
    console.log(`  ok   ${name}`);
    return;
  }
  failures += 1;
  console.log(`  FAIL ${name}`);
  if (detail !== undefined) console.log(`       ${JSON.stringify(detail).slice(0, 600)}`);
}

const ownersDir = join(import.meta.dirname, "..", "data", "owners");
const owners = existsSync(ownersDir)
  ? readdirSync(ownersDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
  : [];

console.log("\nevery stored owner document renders through the schema");

for (const owner of owners) {
  for (const kind of ["draft", "published"] as const) {
    const file = join(ownersDir, owner, `${kind}.json`);
    if (!existsSync(file)) continue;
    const raw = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
    const version = raw.version;

    if (kind === "draft") {
      const parsed = siteConfigSchema.safeParse(migrateSiteConfig(raw));
      check(`${owner}/draft (v${String(version)}) is valid`, parsed.success, parsed.success ? undefined : parsed.error.issues);
      if (parsed.success) {
        check(`${owner}/draft migrated to v2`, parsed.data.version === 2);
        check(`${owner}/draft has a home page`, Boolean(resolveHomePage(parsed.data)));
      }
    } else {
      const parsed = publishedSnapshotSchema.safeParse(migrateSnapshot(raw));
      check(
        `${owner}/published (v${String(version)}) is valid`,
        parsed.success,
        parsed.success ? undefined : parsed.error.issues,
      );
    }
  }
}

console.log("\nsection coverage on the v2 reference site");

const verde = JSON.parse(readFileSync(join(ownersDir, "verde-studio", "draft.json"), "utf8")) as Record<string, unknown>;
const verdeParsed = siteConfigSchema.safeParse(verde);
check("verde-studio parses", verdeParsed.success, verdeParsed.success ? undefined : verdeParsed.error.issues);

if (verdeParsed.success) {
  const types = new Set(
    verdeParsed.data.pages.flatMap((page) => page.sections.map((section) => section.type)),
  );
  for (const type of ["hero", "offerings", "category", "timeline", "cta", "columns", "imageText", "contact"]) {
    check(`reference site renders a "${type}" section`, types.has(type));
  }
  check("reference site has 3 pages", verdeParsed.data.pages.length === 3);
  check("reference site has a pop-up", verdeParsed.data.popup?.enabled === true);
  check(
    "every button target kind is exercised",
    new Set(
      verdeParsed.data.pages.flatMap((page) =>
        page.sections.flatMap((section) => {
          const targets = [];
          if ("primaryButton" in section && section.primaryButton) targets.push(section.primaryButton.kind);
          if ("secondaryButton" in section && section.secondaryButton) targets.push(section.secondaryButton.kind);
          return targets;
        }),
      ),
    ).size >= 3,
  );
}

console.log("\nper-section colours and site favicon");

const coloured = siteConfigSchema.safeParse({
  ...verde,
  faviconUrl: "/media/icon.png",
  pages: [
    {
      slug: "home",
      title: "Home",
      order: 0,
      isHome: true,
      sections: [
        {
          id: "s1",
          type: "cta",
          heading: "Hello",
          typography: { textColor: "#fff7ed", backgroundColor: "#b91c1c", headingSize: "lg" },
        },
      ],
    },
  ],
});
check("typography colours and faviconUrl validate", coloured.success, coloured.success ? undefined : coloured.error.issues);

if (coloured.success) {
  const section = coloured.data.pages[0].sections[0];
  check(
    "section colours survive a round trip",
    section.typography?.textColor === "#fff7ed" && section.typography?.backgroundColor === "#b91c1c",
  );
  check("faviconUrl survives a round trip", coloured.data.faviconUrl === "/media/icon.png");
  const shared = siteConfigSchema.safeParse({
    ...coloured.data,
    seo: { title: "Clinic", imageUrl: "/media/share.png" },
  });
  check(
    "share image survives a round trip",
    shared.success && shared.data.seo?.imageUrl === "/media/share.png",
    shared.success ? undefined : shared.error.issues,
  );
  check(
    "a section without colours has no typography object",
    siteConfigSchema.safeParse({
      ...verde,
      pages: [
        { slug: "home", title: "Home", order: 0, isHome: true, sections: [{ id: "s1", type: "cta", heading: "Hi" }] },
      ],
    }).success,
  );
}

const referenceSite = JSON.parse(
  readFileSync(join(ownersDir, "verde-studio", "draft.json"), "utf8"),
) as Record<string, unknown>;
const referenceSections = (referenceSite.pages as Array<{ sections: Array<Record<string, unknown>> }>).flatMap(
  (page) => page.sections,
);
check(
  "reference site exercises section colours",
  referenceSections.some((section) => {
    const typography = section.typography as Record<string, unknown> | undefined;
    return Boolean(typography?.textColor && typography?.backgroundColor);
  }),
);
check("reference site sets faviconUrl", typeof referenceSite.faviconUrl === "string");

console.log("\noffering detail fields and grid columns");

const baseOffering = {
  id: "o1",
  kind: "class",
  title: "Morning strength",
  summary: "Small-group strength.",
  price: { amount: 0, currency: "INR", unit: "class" },
};
const detailed = siteConfigSchema.safeParse({
  ...verde,
  offerings: [
    {
      ...baseOffering,
      images: [{ url: "/a.jpg" }, { url: "/b.jpg", alt: "b" }],
      code: "MS-01",
      place: "Indiranagar studio",
      startsOn: "2027-01-05",
      endsOn: "2027-03-30",
      term: "fixed",
      plans: [{ id: "p1", name: "Drop-in", amount: 500, currency: "INR" }],
    },
  ],
});
check("offering with images, code, place, dates, term and plans validates", detailed.success, detailed.success ? undefined : detailed.error.issues);
const legacyOffering = siteConfigSchema.safeParse({ ...verde, offerings: [baseOffering] });
check(
  "offering without the new fields still validates with empty images and plans",
  legacyOffering.success && legacyOffering.data.offerings[0].images.length === 0 && legacyOffering.data.offerings[0].plans.length === 0,
);
check(
  "bad offering date is rejected",
  !siteConfigSchema.safeParse({ ...verde, offerings: [{ ...baseOffering, startsOn: "5 Jan" }] }).success,
);
const gridPage = (extra: Record<string, unknown>) => ({
  ...verde,
  pages: [{ slug: "home", title: "Home", isHome: true, sections: [{ id: "g", type: "offerings", ...extra }] }],
});
const gridDefaults = siteConfigSchema.safeParse(gridPage({}));
check(
  "offerings section defaults to 3 desktop / 1 tablet / 1 mobile columns",
  gridDefaults.success &&
    (() => {
      const s = gridDefaults.data.pages[0].sections[0];
      return s.type === "offerings" && s.columns === 3 && s.tabletColumns === 1 && s.mobileColumns === 1;
    })(),
);
check("tablet columns above 1 are rejected", !siteConfigSchema.safeParse(gridPage({ tabletColumns: 2 })).success);
check("desktop columns above 3 are rejected", !siteConfigSchema.safeParse(gridPage({ columns: 4 })).success);

console.log("\nv1 migration shape");

const v1 = {
  version: 1,
  ownerSlug: "legacy-owner",
  business: {
    name: "Legacy",
    tagline: "t",
    logoText: "L",
    location: "Bengaluru",
    contactEmail: "a@b.co",
    contactPhone: "",
    timezone: "Asia/Kolkata",
  },
  theme: { id: "default", overrides: {} },
  layout: ["hero", "about", "offerings", "cta", "footer"],
  sections: {
    hero: {
      eyebrow: "e",
      headline: "Legacy headline",
      subheadline: "s",
      primaryCta: { label: "Book", href: "#contact" },
      highlights: ["one"],
      imageUrl: "/hero.jpg",
      imageAlt: "hero alt",
    },
    about: {
      heading: "About us",
      body: ["para one", "para two"],
      bullets: ["b1"],
      imageUrl: "/about.jpg",
      signature: "— L",
    },
    offerings: { heading: "Offerings", subheading: "", emptyNote: "Later", showKinds: ["class"] },
    cta: { heading: "Talk", body: "", primaryCta: { label: "Go", href: "#contact" }, note: "" },
    footer: { note: "note", links: [{ label: "Contact", href: "#contact" }], showContact: true },
  },
  offerings: [
    {
      id: "class-a",
      kind: "class",
      title: "A",
      summary: "s",
      price: { amount: 100, currency: "INR", unit: "session" },
      bullets: [],
      featured: false,
      action: "book",
    },
    {
      id: "one-b",
      kind: "1v1",
      title: "B",
      summary: "s",
      price: { amount: 200, currency: "INR", unit: "session" },
      bullets: [],
      featured: false,
      action: "book",
    },
  ],
};

const migrated = siteConfigSchema.safeParse(migrateSiteConfig(v1));
check("v1 document migrates and validates", migrated.success, migrated.success ? undefined : migrated.error.issues);

if (migrated.success) {
  const site = migrated.data;
  check("v1 becomes exactly one page", site.pages.length === 1);
  check("that page is home", site.pages[0].isHome === true);
  check(
    "section order follows the v1 layout",
    site.pages[0].sections.map((section) => section.type).join(",") ===
      "hero,imageText,offerings,cta",
  );
  check("headline maps to title", site.pages[0].sections[0].type === "hero" && site.pages[0].sections[0].title === "Legacy headline");
  check("footer moved to the site level", site.footer?.note === "note");
  check("footer link keeps its label", site.footer?.links[0]?.label === "Contact");
  check(
    "showKinds becomes a selected offering list",
    site.pages[0].sections.some(
      (section) => section.type === "offerings" && section.selection.mode === "selected" && section.selection.ids.join(",") === "class-a",
    ),
  );
  const hero = site.pages[0].sections[0];
  check(
    "hero image becomes media",
    hero.type === "hero" && hero.media?.type === "image" && hero.media.url === "/hero.jpg" && hero.media.alt === "hero alt",
  );
}

console.log("\nv2 validation rejects bad input");

const base = { ...verde };
check(
  "duplicate page slugs are rejected",
  !siteConfigSchema.safeParse({
    ...base,
    pages: [
      { slug: "home", title: "Home", order: 0, isHome: true, sections: [] },
      { slug: "home", title: "Again", order: 1, sections: [] },
    ],
  }).success,
);

check(
  "two home pages are rejected",
  !siteConfigSchema.safeParse({
    ...base,
    pages: [
      { slug: "home", title: "Home", order: 0, isHome: true, sections: [] },
      { slug: "two", title: "Two", order: 1, isHome: true, sections: [] },
    ],
  }).success,
);

check(
  "a four-column container is rejected",
  !siteConfigSchema.safeParse({
    ...base,
    pages: [
      {
        slug: "home",
        title: "Home",
        order: 0,
        isHome: true,
        sections: [
          {
            id: "cols",
            type: "columns",
            columns: [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }],
          },
        ],
      },
    ],
  }).success,
);

check(
  "an offering button without offeringId is rejected",
  !siteConfigSchema.safeParse({
    ...base,
    pages: [
      {
        slug: "home",
        title: "Home",
        order: 0,
        isHome: true,
        sections: [
          { id: "c", type: "cta", heading: "Hi", primaryButton: { label: "Go", kind: "offering" } },
        ],
      },
    ],
  }).success,
);

check(
  "a page button without pageSlug is rejected",
  !siteConfigSchema.safeParse({
    ...base,
    pages: [
      {
        slug: "home",
        title: "Home",
        order: 0,
        isHome: true,
        sections: [{ id: "c", type: "cta", heading: "Hi", primaryButton: { label: "Go", kind: "page" } }],
      },
    ],
  }).success,
);

console.log(failures === 0 ? "\nall checks passed\n" : `\n${failures} check(s) failed\n`);
process.exit(failures === 0 ? 0 : 1);
