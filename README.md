# Notio Teams

Public storefront host for NotioX Front Desk owners. Each owner gets a themed site
(hero, about, offerings grid, CTA, footer) that they build as a **draft** and ship by
**publishing** a snapshot.

This repo is **separate** from the Front Desk admin console. Front Desk edits the draft
and calls Publish; this site renders the published snapshot for the public.

- Published sites: `https://<host>/s/<owner-slug>`
- Draft previews: `https://<host>/sandbox/<owner-slug>`
- Directory of all owners: `https://<host>/`

## Sandbox vs published

Two documents per owner, both JSON, both validated against the same schema:

```
data/owners/<owner-slug>/
  draft.json      # what the sandbox renders; edited by the builder / Front Desk
  published.json  # immutable snapshot the public route renders
```

| Route | Reads | Who sees it |
|-------|-------|-------------|
| `/sandbox/:ownerSlug` | `draft.json` | Anyone with the link, to look at. Changing it happens in Front Desk |
| `/s/:ownerSlug` | `published.json` | Public |
| `/` | both (list) | Public directory of owners |
| `/s/:ownerSlug/offerings/:offeringId` | `published.json` | Public offering detail page |
| `/sandbox/:ownerSlug/offerings/:offeringId` | `draft.json` | Owner preview of a detail page |

`/sandbox/...?embed=1` renders only the site (no draft bar); Front Desk's builder
frames the sandbox this way. The flag sticks for the frame's session so in-site links
stay embedded.

### Offerings grid and detail page

An offerings section only renders where the owner added one. Its grid uses `columns`
(1–3) on desktop and one column on tablet and mobile (`tabletColumns` / `mobileColumns`
are fixed at `1`). Breakpoints are container queries on the section (56rem), so the
sandbox, which can sit in a narrow frame, matches what a visitor sees.

Each card (image on top, details and price below) opens the offering's detail page:
gallery and details (title, description, offering code, place, dates, monthly or fixed
term) on one side, the plan picker with prices on the other, and the remaining details
below. All of those offering fields are optional (`images`, `code`, `place`, `startsOn`,
`endsOn`, `term`, `plans`); the page shows only what is set. The Book button is still the
stub described under "Out of scope": it opens the contact section with
`?offering=<id>&plan=<id>&intent=…`, and the contact form pre-fills the message. Prices
come only from the owner's plans or storefront price; an unset price reads "Price on
request". Card and detail layout are adapted from Frappe Shop (MIT); see
`THIRD_PARTY_NOTICES.md`.

**Publish is a copy, not a flag.** `POST /api/sites/:ownerSlug/publish` reads the draft,
validates it, and writes a new `published.json` containing `publishedAt`, `publishedBy`
and the full config. Editing the draft afterwards does not change the live site until
the next publish — this is what makes the sandbox safe to iterate in.

If an owner has never published, `/s/:ownerSlug` returns 404 with a "not published yet"
page rather than leaking draft content.

## Theme folder layout

Themes are code, not data. A theme owns tokens and any sections it wants to restyle:

```
themes/
  index.ts                 # registry: theme id → ThemeDefinition, getTheme(id)
  types.ts                 # ThemeDefinition, SectionProps, resolveTokens, themeCssVars
  default/
    index.ts               # the ThemeDefinition
    tokens.ts              # colors, fonts, radius
    sections/
      Hero.tsx  About.tsx  Offerings.tsx  Cta.tsx  Footer.tsx
  clinic/
    index.ts               # reuses default About/Cta/Footer, overrides Hero + Offerings
    tokens.ts
    sections.tsx
```

A `ThemeDefinition` is:

```ts
{
  id, name, description,
  tokens: { colors, fonts, radius },
  layout: SectionKey[],                  // default section order
  sections: Record<SectionKey, Component>
}
```

Owners layer per-site overrides on top of the theme's tokens (`site.theme.overrides`),
so adding a theme never requires touching an owner's data. Section order comes from
`site.layout`, which means the same theme can render hero-first for one owner and
offerings-first for another.

To add a theme: create `themes/<id>/`, export a `ThemeDefinition`, and register it in
`themes/index.ts`. Anything you omit falls back to the section list you provide —
`clinic` demonstrates this by importing `default`'s About/Cta/Footer unchanged.

Tokens surface to CSS as custom properties (`--c-bg`, `--c-primary`, `--f-heading`,
`--r-card`, …) via `themeCssVars`, so sections style with `style={{ color: "var(--c-text)" }}`
and never hardcode a palette.

## Publish flow / API

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/sites` | List owners + draft/published state |
| `GET` | `/api/sites/:slug/draft` | Read the draft config |
| `PUT` | `/api/sites/:slug/draft` | Replace the draft (body is a full `SiteConfig`). Needs the key |
| `GET` | `/api/sites/:slug/published` | Read the published snapshot (404 if never published) |
| `POST` | `/api/sites/:slug/publish` | Copy draft → published snapshot. Needs the key |
| `GET` | `/api/themes` | Theme manifest |

**Only Front Desk may save or publish.** Both writes need `Authorization: Bearer <NOTIO_TEAMS_KEY>`,
the same value Front Desk has under the same name (`server/lock.ts`). Without it the answer is `401`.
When this service has no key of at least 32 characters, every write is refused with `503`. Reading
needs no key.

Publish responds with the public path so the caller can link to it:

```bash
curl -X POST https://<host>/api/sites/raju-patel/publish \
  -H "Authorization: Bearer $NOTIO_TEAMS_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"publishedBy":"front-desk"}'
# → {"ok":true,"ownerSlug":"raju-patel","publishedAt":"…","publicPath":"/s/raju-patel"}
```

The contract lives in `shared/schema.ts` (zod). Front Desk should build a `SiteConfig`
against that schema; invalid bodies are rejected with `400` and the zod issue list.

## Storage — what is real today

`server/store.ts` has two interchangeable implementations behind one `SiteStore`
interface. Which one runs is decided by env vars:

| Condition | Store | Behaviour |
|-----------|-------|-----------|
| `GITHUB_TOKEN` + `NOTIO_GITHUB_REPO` set | `GitHubStore` | Reads/writes `data/owners/**` through the GitHub Contents API. Publish commits to this repo and is live immediately — no redeploy. |
| otherwise | `FsStore` | Reads/writes `data/owners/**` on local disk. Used by `npm run dev`. |

**Deployed behaviour.** `GITHUB_TOKEN` and `NOTIO_GITHUB_REPO` are set for Production, so
the live site reports `"store": "github"` at `GET /api/sites` and publishes commit to this
repo. Two things to know:

- **Env vars apply at build time.** A deployment built before the vars existed keeps the
  read-only `fs` store. Adding them needs a new deployment, not a "redeploy" — Vercel
  redeploys reuse the original build's env. Check `GET /api/sites` → `store` must be
  `github`.
- **Vars are Production-only.** Preview deployments fall back to `fs` and cannot write.

A classic PAT needs the `repo` scope; a fine-grained one needs Contents: read and write on
this repo. When no writable store is available, `PUT draft` / `POST publish` return `500`
with an actionable message rather than silently pretending to save.

Publish commits touch only `data/`, and `scripts/ignore-build.mjs` (Vercel's Ignored Build
Step) skips the rebuild for them — the functions read their data back through the GitHub
API at request time, so a content-only commit needs no new build.

**Not yet built:** Supabase. Moving there means adding a third `SiteStore` class that
satisfies the same interface (list / read / write) — the renderer, the API handlers and
the schema stay untouched. That is the intended migration path once Front Desk needs
per-owner auth on writes.

Reads fall back to `data/seed.ts` (bundled at build time) so a fresh deploy renders the
demo sites before any backend is configured.

## Local development

```bash
npm install
npm run dev          # http://localhost:5173  — includes the API at /api/*
npm run typecheck
npm run build
```

`vite.config.ts` mounts a dev middleware that calls the same handlers as the Vercel
functions in `api/`, so local and deployed behaviour match. One difference: writing to
files on your own computer needs no key unless `NOTIO_TEAMS_KEY` is set.

`npx tsx scripts/check-lock.ts` checks that nobody can save or publish without the key.

Seeded demo owners:

- `/sandbox/raju-patel` and `/s/raju-patel` — `default` theme, 4 offerings
- `/sandbox/mira-clinic` and `/s/mira-clinic` — `clinic` theme, 2 offerings

## Deploy (Vercel)

`vercel.json` pins the Vite framework preset, `dist` output, an SPA rewrite that
excludes `/api/*`, and raises the function timeout to 30s.

Environment variables for Production:

| Variable | Value |
|----------|-------|
| `GITHUB_TOKEN` | Fine-grained token on `uday3756/notio-teams` with **Contents: Read and write** |
| `NOTIO_GITHUB_REPO` | `uday3756/notio-teams` |
| `NOTIO_GITHUB_BRANCH` | `main` |
| `NOTIO_TEAMS_KEY` | A long random value, the same in Front Desk's project. `openssl rand -hex 32` makes one. To change it, set the new value in both and redeploy both |

Then:

```bash
npx vercel link --project notio-teams
npx vercel --prod
```

## Out of scope (deliberately)

Stripe checkout is a stub: an offering card opens its detail page, whose "Book / Inquire"
link carries `?offering=<id>&plan=<id>&intent=<book|inquire>` and jumps to the contact section. No payment is
taken and no booking is created. Franchise Hub / Omnify packages, parties, facilities and
POS are not part of this site.
