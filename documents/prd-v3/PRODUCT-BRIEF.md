# PRODUCT-BRIEF.md — VGC Analyzer v3 Backlog

Status: exploration / pre-PRD · Date: 2026-11-27 · Method: ecc product-lens (diagnostic + ICE prioritization)

---

## 1. Raw backlog (as captured)

1. **Complete redesign.** The current "Esports Terminal" style is too dark and too techy. Reuse the design language of `newblog` (azizhudaya.my.id). Use the Gen 9 / Champions **move-type icons**, and color moves with the same type colors.
2. **Team auto-generation.** Generate teams for a situation (rain, sand, …). The current templates (`src/data/templates/*`) have too few combinations. Make it flexible with a **"hidden cost"** weight on species, abilities, moves, natures and held items: a high weight means "recommend this into that play". Also explore **random team** and **build around a chosen Pokémon**.
3. **Go live.** The app only runs on localhost. Deploy it on the existing `afh-infra` VPS (shared with `prd-shortlink-project`), **reuse the shortlink Google session** to save draft teams, and **share teams through shortlinks**.

---

## 2. Product diagnostic

| Question | Answer |
|---|---|
| Who is it for? | Me first (a VGC player building Champions/SV teams), then friends and community players I send a link to. |
| Pain | Building a team from scratch is slow. Templates are fixed, and "what fits rain?" lives in my head or on Pikalytics. Teams only exist in one browser's localStorage and can't be shared. |
| Why now | v2 shipped multi-game, templates, and move coverage. The VPS has about 1.2 GB of headroom, and the shortlink already has Google auth and a links API. The marginal infra cost is close to zero. |
| 10-star version | Say "rain team that beats the top-5 meta" and get 3 explained, legal teams. Tweak one, save it to your account, and send `afhs.my.id/xyz` to a friend who opens it ready to edit. |
| MVP | Public URL plus share-by-link with no backend (team encoded in the URL, shortened by shortlink). |
| Anti-goals | No own auth system. No second Postgres. No SSR server if static works. No ML. No scraping sites whose ToS forbid it. No shipping official Nintendo/TPC artwork. |
| How we know it works | Number of shared links created (shortlink already counts clicks: `link_clicks_daily`), return visits, and how many generated teams are kept rather than discarded. |

**Verdict: GO.** Order: deploy → redesign → generator. Rationale in §6.

---

## 3. Exploration — Redesign

### What to take from newblog (`newblog/app/globals.css`)
- Tokens: `--canvas #f5f5f7`, `--ink #1d1d1f`, `--mute #6e6e73`, `--line #e5e5ea`, `--tile #e8e8ed`, `--accent #0b7a55` (links), `--fill #16b981` (buttons, always with ink text), plus a dark variant (`#000` canvas, `#161617` tiles).
- Type scale (`--text-micro` … `--text-hero`), tight display tracking, `--radius-media 1.125rem`, `--ease-apple`, Geist Sans/Mono.
- Class-based dark mode (`@custom-variant dark`). Light is the default; dark is optional.

**Approach:** both projects use Tailwind 4, so port the token block, then remap the `--term-*` tokens in `src/app/globals.css` onto the new ones. That gets about 70% of the restyle without touching components. Then do a component pass that removes the scanlines, HUD borders and monospace-everywhere styling. The existing spec `docs/superpowers/specs/2026-04-20-theme-bento-contrast-design.md` is superseded once this lands.

### Type icons and colors
Gen 9-style palette (the community-standard values Showdown and Bulbapedia use, to replace the current HUD-tuned `--type-*`):

| Type | Hex | Type | Hex | Type | Hex |
|---|---|---|---|---|---|
| Normal | `#9FA19F` | Fire | `#E62829` | Water | `#2980EF` |
| Electric | `#FAC000` | Grass | `#3FA129` | Ice | `#3DCEF3` |
| Fighting | `#FF8000` | Poison | `#9141CB` | Ground | `#915121` |
| Flying | `#81B9EF` | Psychic | `#EF4179` | Bug | `#91A119` |
| Rock | `#AFA981` | Ghost | `#704170` | Dragon | `#5060E1` |
| Dark | `#624D4E` | Steel | `#60A1B8` | Fairy | `#EF70EF` |

- Use one `TypeBadge`/`TypeIcon` component everywhere: move chips, coverage, weakness alerts, synergy matrix.
- **Contrast:** Electric, Ice, Normal, Flying, Rock, Steel and Fairy need **ink text**, the rest need white. Encode this as a per-type `on` color and check against WCAG AA on the light canvas.
- **IP caution (important once public):** the official in-game type icons are Nintendo/Game Freak artwork. For the live site, use **community-redrawn SVGs** under a permissive license (for example `duiker101/pokemon-type-svg-icons`; verify the license before use) or draw simple glyphs ourselves. Do not rip assets from the game or from Serebii.

---

## 4. Exploration — Team generation ("hidden cost")

### Reframe
"Hidden cost" works best as an **affinity weight**: for every entity *e* (species, ability, move, item, nature, Tera type) and every archetype tag *t*, store `affinity(e, t) ∈ [0, 1]`. High affinity means "recommend this into that play". A team's score for an archetype is:

```
score(team, t) = Σ slots [ w_s·aff(species,t) + w_a·aff(ability,t) + w_m·Σ aff(move,t) + w_i·aff(item,t) + w_n·aff(nature,t) ]
               + role_coverage(team, t)          // has a setter, an abuser, speed control, a pivot…
               + type_coverage(team)              // reuse existing type-effectiveness + moves-coverage
               − redundancy_penalty(team)         // 3 weaknesses to Ground, 2 Fake Out users…
               − legality_violations(team)        // species clause, item clause, regulation bans
```

Generation is a **beam search** over the 6 slots: seed with a setter, fill the rest by marginal score gain, and keep the top-N for diversity. This runs in the browser in milliseconds, with no server needed.

### Archetype tags (start set)
`rain`, `sun`, `sand`, `snow`, `trick-room`, `tailwind`, `hyper-offense`, `balance/goodstuffs`, `redirection`, `fake-out-pressure`, `intimidate-cycle`, `setup-sweeper`, `perish-trap`, `psyspam (Psychic Terrain)`, `electric-terrain`. Each archetype also defines **role slots** (for example rain = 1–2 setters, 2+ abusers, 1 speed-control backup, 1 anti-sun/anti-TR answer).

### Where the data comes from (3 layers, cheapest first)

| Layer | Source | What it gives | License / risk |
|---|---|---|---|
| **1. Mechanics-derived tags** (deterministic) | `@pkmn/dex` / `@pkmn/data` (Showdown data as npm packages) | Ability effects (Drizzle → rain setter; Swift Swim, Rain Dish, Hydration → rain abuser), move fields (`weather`, `terrain`, `priority`, `flags`, Trick Room, Tailwind, Follow Me), items (Damp Rock, Heat Rock, Room Service), natures by stat | MIT. Most affinities come from about 150 lines of rules. |
| **2. Usage priors** | Smogon monthly stats, `smogon.com/stats/<YYYY-MM>/chaos/gen9vgc…-<cutoff>.json` | Per species: ability, item, move, spread (nature+EVs), Tera usage, **teammates co-occurrence**, checks & counters | Public JSON. Fetch at build time with a script, commit the snapshot, and refresh monthly. |
| **3. Curated roles** | Showdown random-battles doubles sets (`data/random-battles/gen9/doubles-sets.json` in the pokemon-showdown repo) | Hand-made role labels and full sets per species | MIT. Ideal for **Random Team** and as default sets. |
| (override) | Hand-edited `affinity-overrides.ts` | Meta knowledge the rules miss | Ours. |

Final affinity = `rules × α + usage_prior × β + override`. Keep α, β tunable in one config file.

**Pikalytics:** don't scrape it. Use Smogon stats for the same signal.

**Champions:** usage stats may not exist yet for Champions formats, so verify which format IDs Smogon/Showdown publish. Fallback: Layer 1 + overrides only, plus the existing Serebii-sourced item list (`src/data/items.ts`). The pipeline has to work with layer 2 missing.

### Three generator modes (shared engine)
1. **Archetype:** "build me rain". Seed = top setters by affinity.
2. **Build around:** "team around Pelipper/Kingambit". Seed = the chosen species. Archetype inferred from its top tags, teammates boosted by the Smogon co-occurrence matrix.
3. **Random:** weighted sampling from usage priors or random-battle sets, under legality constraints, with **lock slots** so you can reroll the other 5. This is the cheapest mode and fun to play with.

Every generated team should show **"why"** text per slot ("Swift Swim, 0.92 rain affinity; covers your Ground weakness"). That's the difference between a feature people trust and one they ignore.

---

## 5. Exploration — Deployment and shortlink integration

### Facts from the infra repos
- VPS is **2 GB**, shared. Budget headroom is **~1.2 GB** (`shortlink/docs/PRD-shortlink-v2.md` §7.5). Every container needs a memory limit, and Next builds must happen in CI, never on the VPS (CD-01).
- New containers must be registered in `afh-infra/docs/NETWORKS.md` and routed in `afh-infra/Caddyfile`.
- This app is already **`output: "export"`** (static). Serving it costs about **0 MB of RAM** (Caddy `file_server`, or an nginx-unprivileged container at ~5 MB).
- The shortlink session cookie is set **without `Domain`**, so it is host-only on `app.afhs.my.id` (`shortlink/api/internal/httpserver/session.go:34`). The Caddyfile deliberately keeps cookies off the redirect host `afhs.my.id`.

### Key decision: where the app lives
| Option | Session sharing | Verdict |
|---|---|---|
| `vgc.afhs.my.id` subdomain | Needs `Domain=afhs.my.id` cookie, which **leaks the session to the redirect host**. That breaks a shortlink design rule. | ✗ |
| **`app.afhs.my.id/vgc/`** (Next `basePath: '/vgc'`) | Same origin: the cookie and `/api/auth/me` CSRF flow work unchanged. No CORS. | ✓ **Recommended** |
| Separate domain + token exchange | Works, but you'd be building SSO. | ✗ overkill |

**Security trade-off of same-origin:** any XSS in the VGC app can call the shortlink API as the user (create links, delete links). Mitigate with a strict CSP on `/vgc/*` (no inline script, `connect-src 'self'`), no `dangerouslySetInnerHTML`, and Showdown-paste import treated as untrusted text. Accept this consciously.

### Share flow — two tiers
1. **Tier A (no backend, ship first):** serialize the team, compress it (`lz-string` → URL-safe base64), and put it in the hash, e.g. `app.afhs.my.id/vgc/#t=…`. A signed-in user clicks "Share" → `POST /api/links` on the shortlink API → `afhs.my.id/abc12`. Nothing is stored server-side, and the hash never reaches Safe Browsing or the logs. *Check the shortlink's max URL length against a 6-mon payload (about 600–900 chars compressed).*
2. **Tier B (accounts):** cloud drafts. Add `/api/vgc/drafts` (list/get/put/delete) to the **shortlink Go API** behind its existing session + CSRF middleware, with a new migration:
   ```sql
   CREATE TABLE vgc_drafts (
     id UUID PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     game_mode TEXT NOT NULL, name TEXT NOT NULL, payload JSONB NOT NULL,
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
   CREATE INDEX vgc_drafts_user_idx ON vgc_drafts (user_id, updated_at DESC);
   ```
   Cap drafts per user (for example 50) and payload size (for example 16 KB). Local zustand persistence stays the offline source, with cloud sync on sign-in.
   *Alternative:* a separate `vgc-api` container (~25 MB) that validates sessions by calling `/api/auth/me`. That's cleaner ownership but more moving parts. Start inside shortlink and split later if it grows.

**Is it neat?** Yes. Zero new auth, near-zero RAM, and the shortlink gains real usage from it.

---

## 6. ICE prioritization

Score = Impact × Confidence ÷ Effort (1–5 each).

| # | Item | I | C | E | ICE | Depends on |
|---|---|---|---|---|---|---|
| 1 | **Deploy static at `app.afhs.my.id/vgc/`** (basePath, CI build, Caddy route, CSP) | 5 | 4 | 2 | **10.0** | — |
| 2 | **Share Tier A**: URL-hash encoding plus "Shorten" via the shortlink API | 4 | 4 | 2 | **8.0** | 1 |
| 3 | **Design tokens port** from newblog plus Gen 9 type palette and `TypeBadge` | 4 | 5 | 3 | **6.7** | — |
| 4 | **Random team** using the random-battles sets, with lock and reroll | 3 | 4 | 2 | **6.0** | 6 (light) |
| 5 | **Affinity data pipeline, layer 1** (`@pkmn/dex` rules → `affinity.json`) | 4 | 4 | 3 | **5.3** | — |
| 6 | **Component redesign pass**: remove the terminal aesthetic, add type SVG icons | 4 | 4 | 4 | **4.0** | 3 |
| 7 | **Cloud drafts** (Tier B, shortlink API + migration) | 3 | 4 | 3 | **4.0** | 1 |
| 8 | **Build-around generator** (seed species + teammates matrix) | 5 | 3 | 4 | **3.8** | 5, 9 |
| 9 | **Usage-prior ingest, layer 2** (Smogon stats snapshot script) | 4 | 3 | 3 | **4.0** | — |
| 10 | **Archetype generator** (beam search + role slots + "why" text) | 5 | 3 | 5 | **3.0** | 5, 9 |

### Recommended roadmap
- **Phase 1 — "Live and shareable" (about 1 week):** #1, #2. Smallest step that changes how the app gets used.
- **Phase 2 — "Looks like mine" (about 1–2 weeks):** #3, #6. Do this before announcing the URL anywhere.
- **Phase 3 — "Data foundation" (about 1 week):** #5, #9, then #4 as the first visible payoff.
- **Phase 4 — "Smart builder" (2–3 weeks):** #8, then #10. Build-around comes first because its signal (teammates co-occurrence) is the strongest.
- **Phase 5:** #7 cloud drafts, once people actually share links (wait for that demand signal).

---

## 7. Extra ideas worth considering

| Idea | Why | Rough cost |
|---|---|---|
| **Meta matchup lab:** score your team vs the top-20 usage threats (`src/data/meta-threats.ts` already exists) | Turns the generator's goal into "beats the meta" | M |
| **Damage calc** via `@smogon/calc` (MIT) on hover in the matchup view | VGC players live in calcs | M |
| **Regulation legality checker** (bans, restricted count, item clause) | Required by the generator anyway, so expose it | S |
| **"Explain this team"**: reuse the affinity engine on a *hand-built* team ("this is 70% Trick Room; you're missing a setter backup") | Same engine, more value for players who build by hand | S |
| **Share preview page** at `/vgc/s/?id=` with sprites and types, plus a clean OG image later (needs a server-side render or a CI-generated image) | Links look good in Discord/WhatsApp | M |
| **PWA / offline**: the app already persists to localStorage + idb | Works at tournaments with bad Wi-Fi | S |

---

## 8. Open questions
1. Which Smogon/Showdown format IDs exist for **Champions** right now, and do monthly stats exist for it?
2. Shortlink max destination URL length, and whether share-link creation should count against the new-account daily quota.
3. Should dark mode be kept at all, or light-only like the blog's default?
4. Should the VGC app be listed on azizhudaya.my.id's `/work` as a case study? It's a good hiring artifact.

## 9. Next step
Turn Phase 1 into a PRD/RFC with `/prd-create` (or `product-capability`), then `/prd-rfcs`, following the `documents/prd-v2/` structure. Read `node_modules/next/dist/docs/` on `basePath` + `output: "export"` for Next 16 before implementing (AGENTS.md).
