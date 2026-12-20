# VGC Analyzer

A team builder and analyser for **Pokémon Champions** VGC doubles. Build a team of six, check it
against the current regulation set, and see its weaknesses, coverage and speed at a glance.

Live at **https://app.afhs.my.id/vgc/**.

## Features

- **Champions regulations.** Reg M-D is the default, and M-C can be picked from the header (or opened
  with `?reg=`). Species, moves, items, Mega Stones and abilities follow each regulation's legality, and
  each regulation keeps its own team.
- **Team builder.** Six cards that flip between moves and stats, plus a full editor per Pokémon: ability
  (with a one-line description), item, moves, stat points and Mega Evolution.
- **Analysis.** Shared weaknesses, move coverage, the synergy matrix, speed tiers and damage categories.
  On desktop this is a side column; on phones it is a bar that opens as a bottom sheet.
- **Templates.** Start from top teams of Reg M-C Regionals.
- **Import and export.** Paste to or from Pokémon Showdown's teambuilder.
- **Share.** The team is encoded into the URL and can be shortened into a link.
- **Light and dark theme.** It follows the system until you pick one with the header toggle.

Scarlet & Violet support is paused. Its code stays behind `ENABLE_SV` in `src/lib/feature-flags.ts`.

## Getting started

Requires Node 22.

```bash
npm install
npm run dev      # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Static export into `out/` |
| `npm test` | Jest unit and component tests |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check |
| `npm run gen:champions` | Regenerate the regulation datasets (see below) |

> This repo uses **Next.js 16**, whose APIs and conventions differ from older versions. Read the guide in
> `node_modules/next/dist/docs/` before changing framework code (see `AGENTS.md`).

## Tech stack

Next.js 16 (App Router, static export), React 19, TypeScript, Tailwind CSS 4, Zustand for team and UI
state, TanStack Query (cached in IndexedDB) for PokéAPI data, Zod, Recharts, and Jest with Testing Library.

## Project layout

```
src/
  app/          routes (/champions, /scarlet-violet) and globals.css (theme tokens)
  components/   layout (header, theme switch) and shared UI (segmented tabs, bottom sheet, selects)
  features/     team-builder, analytics, synergy-matrix, speed-tier, moves-coverage,
                weakness-alerts, templates, showdown-io, share, …
  lib/          regulation data access, stat maths, type effectiveness, share codec, theme
  store/        Zustand stores (team sheets, UI)
  data/         generated Champions datasets and templates
scripts/        dataset generator and the CSP header builder
deploy/         nginx config and the VPS deploy script
documents/      PRDs, RFCs and plans
```

## Regulation data

The Champions datasets in `src/data/champions/` (`reg-m-*.json`, `moves-m-*.json`) are generated. Don't
edit them by hand. `scripts/gen-champions-data.mjs` checks out Pokémon Showdown at a pinned commit and
reads each regulation's format: its mod for stats, learnsets and items, its rule table for bans.

- **Showdown updated Champions:** bump `SHOWDOWN_COMMIT` and run `npm run gen:champions`.
- **A new regulation:** add its format to `REGULATIONS` in the script and to
  `src/data/champions/regulations.ts`, then rerun.

## Deployment

Releases go through CI/CD only: merge to `main` and `.github/workflows/deploy.yml` runs

```
checks (typecheck · lint · test · build) → Docker image → ghcr.io → deploy to the VPS → smoke test
```

Pull requests run the four checks only, in parallel. The site is a static export served by unprivileged nginx under
`/vgc/`. Never build on the VPS or deploy by hand. See [`deploy/README.md`](deploy/README.md) for the
server setup.
