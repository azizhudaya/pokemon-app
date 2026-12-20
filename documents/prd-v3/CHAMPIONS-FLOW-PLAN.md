# Champions flow and move selection: requirements and plan

Branch: `feat/champions-move-selection` · Date: 2026-11-29 · Status: decisions final, implementation not started

---

## 1. Context and research

### Regulations
- Champions names its rulesets **M-A, M-B, M-C, M-D**. "Reg C" is **Regulation Set M-C**.
- **M-C** runs **2026-09-09 to 2026-12-02**. **M-D** starts next week (around 2026-12-02). Its additions are not published yet.
- **M-C rules:** doubles (bring 4 to 6), level 50, no duplicate held items, one Mega Evolution per battle, no Mythical or Restricted Legendary Pokémon, no other move or item bans. Only items that exist in Champions are usable (for example, Assault Vest does not).
- **M-C roster:** 349 legal entries, of which 267 are species and forms and 82 are Megas.
  - M-C added 26 Pokémon or forms (for example Rillaboom, Cinderace, Inteleon, Salamence, Baxcalibur) and 6 Megas (Absol Z, Garchomp Z, Lucario Z, Salamence, Golisopod, Baxcalibur).
- **M-C moves:** the move pool differs from Scarlet/Violet and changes per regulation.
  - Added in M-C: 15 moves, for example Pyro Ball, Glaive Rush and Revival Blessing.
  - Patched mid-season: Meteor Assault 150 to 170, Slash 70 to 80, Wish and Strength Sap PP 10 to 5.
  - Learnsets changed: Archaludon lost Metal Burst and Mirror Coat, Politoed lost Pound.
- **Sources:** [Serebii M-C](https://www.serebii.net/pokemonchampions/rankedbattle/regulationm-c.shtml) · [dexdb M-C](https://dexdb.io/champions/regulations/m-c/) · [pokechamp.gg](https://pokechamp.gg/database/regulations) · [Bulbapedia M-C](https://bulbapedia.bulbagarden.net/wiki/Regulation_Set_M-C)

### Data source: `@pkmn/*` (checked 2026-11-29)

| Candidate | Champions coverage | Verdict |
|---|---|---|
| **`@pkmn/dex` + `@pkmn/data` + `@pkmn/mods` 0.11.0** (npm, MIT, packaged Pokémon Showdown data, source [pkmn/ps](https://github.com/pkmn/ps), published 2026-11-09) | `@pkmn/mods` ships `champions` (M-C) and `championsregmb` (M-B). Matches every M-C check made: 349 legal entries, Mewtwo illegal, Slash 80, Meteor Assault 170, Wish 5 PP, Archaludon has no Metal Burst, Rillaboom has 67 moves. Also has Mega Stones (`requiredItem`), move `shortDesc`, and `accuracy: true` for never-miss moves. | ✅ **Single data source** |
| PokeAPI | Has a `champions` version group, but learnsets are stale (Archaludon keeps Metal Burst, Rillaboom has 0 moves), Slash is still 70, and there is no regulation legality. | ❌ for data |
| Small GitHub scrapers | No licence, 0–3 stars, no stable schema. | ❌ |

Champions engine rule to apply: **PP shown in game = base PP capped at 20, then `(pp / 5 + 1) * 4`** (moves without PP boosts keep their base PP). So Protect is 8 and Heat Wave is 12.

### Sprites (checked against all 349 legal entries)
- `@pkmn/img` gen5 resolves **338 of 349**, including all Gen 9 species (33/33).
- **11 Megas are missing:** Raichu X, Raichu Y, Staraptor, Scolipede, Scrafty, Eelektross, Pyroar, Malamar, Barbaracle, Dragalge, Falinks. These use the **PokeAPI pixel sprite**.
- Some newer Megas that do load (seen: Baxcalibur, Absol Z) look like downscaled renders. Accepted.
- The generator resolves one final sprite URL per entry and fails if any entry has none.
- Add `https://play.pokemonshowdown.com` to `img-src` in `scripts/csp-header.mjs`.

### Audit of current data against M-C (2026-11-29, `@pkmn/mods` 0.11.0)
- **Items:** 166 legal (81 Mega Stones, 85 others). Item availability for Assault Vest, Choice Band, Choice Specs, Eviolite, Safety Goggles, Covert Cloak, Clear Amulet (all unavailable) and Life Orb, Expert Belt, Rocky Helmet, Choice Scarf, Focus Sash (available) was confirmed on [Serebii](https://www.serebii.net/pokemonchampions/items.shtml).
- **App item list:** nothing illegal in it, but **27 legal items are missing**, including Life Orb, Expert Belt, Rocky Helmet, Light Clay, the weather rocks, the terrain seeds and Air Balloon. The generated item list fixes this.
- **Templates: 9 of 10 have at least one problem.**

| Problem | Where |
|---|---|
| Assault Vest (unavailable) | Mega Charizard Y Sun (Electivire); Tyranitar in Kangaskhan Offense, Gardevoir Tailwind, Lucario Balance, Metagross Bulky Offense, Garchomp Earthquake Spread |
| Choice Band (unavailable) | Scizor in Kangaskhan Offense, Gardevoir Tailwind, Garchomp Earthquake Spread |
| Choice Specs (unavailable) | Gardevoir in Kangaskhan Offense, Tyranitar Sand |
| Covert Cloak, Safety Goggles, Eviolite (unavailable) | Gardevoir Tailwind (Whimsicott), Rain (Incineroar), Metagross Bulky Offense (Riolu) |
| Illegal species | Electivire (Charizard Y Sun), Riolu (Metagross Bulky Offense) |
| Move not learnable | Incineroar Knock Off (Rain); Indeedee-F Expanding Force (Trick Room) |
| Duplicate held items | Rain (Focus Sash); Tyranitar Sand (Focus Sash, Life Orb) |

- **Meta threats:** 5 of 8 are not legal (Flutter Mane, Iron Hands, Chien-Pao, Urshifu-Rapid-Strike, Amoonguss).
- Name mapping note: the app's `indeedee-female` is Showdown's `Indeedee-F`, one of the generator's override cases.

### What exists today
- **Pages:** `/champions` and `/scarlet-violet` render `BuilderShell`. The game toggle is in `src/components/layout/app-header.tsx`.
- **Picker** (`pokemon-picker.tsx`): the whole PokeAPI index (about 1300 entries), no legality filter, no Mega entries.
- **Moves** (`move-select.tsx`): every move from every game (`species.moves`), A to Z, name only.
- **Mega data** (`mega-forms.ts`, `mega-evolution-map.ts`): hand-written, 59 entries, about 23 M-C Megas missing.
- **Fields:** `ability-select.tsx` is always a dropdown. `item-select.tsx` always offers "No item". Mega is a toggle button in `roster-slot.tsx`.
- **Saved data:** `TeamSlot` stores `speciesId` (a **PokeAPI id**) and `speciesName`, plus **kebab-case slugs** for `ability`, `item` and `moves` (for example `motor-drive`, `choice-scarf`, `heat-wave`). Templates, share links and the codec rely on this.

---

## 2. Requirements

| # | Requirement | Acceptance criteria |
|---|---|---|
| R1 | **Champions only** | No game toggle in the header. `/scarlet-violet` redirects to `/champions`. SV code stays behind a flag. The Tera Type field is hidden in Champions; stored data is not touched. |
| R2 | **Regulation-legal roster** | The picker lists only species and forms legal in the active regulation (Rotom-Wash, Alolan Ninetales, Paldean Tauros included; Mewtwo absent). The active regulation is chosen **automatically by date**. The header shows a small label such as "Reg M-C". |
| R3 | **Searching a Mega sets its stone** | "Mega Charizard X" and "Mega Charizard Y" appear as their own results. Picking one sets the base species, the matching stone and `megaEvolved = true`. The item is never "None". |
| R4 | **Rich move options** | Each option shows type, category, power, accuracy, PP and a short effect, with Champions values. |
| R5 | **Moves sorted by type** | One flat list without headers, ordered by type (Normal → Fairy), then A to Z within each type. |
| R6 | **Moves legal per regulation** | Only moves in the species' learnset for the active regulation are selectable. Saved moves that become illegal are flagged, never deleted silently. |
| R7 | **No dropdown without a choice** | A single-ability species shows a read-only ability. A Mega-evolved slot shows a read-only stone and a read-only Mega ability. |
| R8 | **Mega Evolve prompt** | Choosing a compatible stone in the item field opens "Mega Evolve Charizard into Mega Charizard Y?". Confirm locks the item and switches types, stats and ability. Cancel keeps the base form holding the stone. "Revert to base form" unlocks the item. A base form holding its stone has a "Mega Evolve" button under the item field. |
| R9 | **More than one Mega** | If a team has more than one Mega Stone holder, show a warning ("Only one can Mega Evolve per battle"). Do not block. |
| R10 | **Duplicate held items** | If two or more Pokémon on a team hold the same item, show a warning naming it. Do not block. |

### Out of scope
Team generator, redesign beyond the moves picker, reviving SV, speed tiers, a manual regulation selector, changing `TypeIcon` contrast (icons stay white).

### Decisions (confirmed by the user, 2026-11-29)
1. Sprites: `@pkmn/img` gen5, PokeAPI pixel for the 11 missing Megas.
2. Move order: by type, then A to Z, no headers.
3. Tera Type field hidden.
4. Regulation picked automatically by date.
5. Multiple Megas: warning only.
6. Type icons stay white.

---

## 3. Plan

TDD throughout (`npm test`). Each phase ends green on typecheck, lint and test, and is checked in the browser.

### Phase 0: Data generator (spike first)
1. `scripts/gen-champions-data.mjs`, with `@pkmn/dex`, `@pkmn/data`, `@pkmn/mods` and `@pkmn/img` as **devDependencies** pinned exactly. They are not shipped to the client.
2. Build one dataset per regulation (`champions` = M-C, `championsregmb` = M-B) into `src/data/champions/`:
   - `regulations.ts`: `{ id, label, startsOn, endsOn, load() }`.
   - `reg-<id>.json`: `species[]` (pokeapiId, slug, displayName, dexNo, types, abilities, baseStats, spriteUrl, `megas[]` with stone slug, types, ability, baseStats, spriteUrl), `learnsets`, legal `items`.
   - `moves-<id>.json`: slug, name, type, category, power, accuracy (number, `"never-miss"` or null), PP (in-game value, see §1), priority, shortDesc.
3. **Keep the saved format.** Emit the same kebab-case slugs the app stores today, and each species' **PokeAPI id and slug**. This needs one lookup against the PokeAPI index at generation time (not at runtime) plus a small override table for forms. The generator fails on any unmapped entry.
4. Size budget: dynamic `import()` per regulation, under 120 KB gzip.
5. Tests:
   - 267 species and forms plus 82 Megas in M-C; every Mega has a stone and a sprite.
   - Every legal species has a non-empty learnset (forms that inherit, such as Rotom-Wash, included).
   - Rillaboom legal, Mewtwo not; Archaludon has no Metal Burst; Slash is 80.
   - Slugs round-trip for tricky names (Will-O-Wisp, King's Rock, Charizardite Y).

### Phase 1: Champions-only shell (R1)
- Remove the game segment from `app-header.tsx`; add the regulation label.
- Redirect `/scarlet-violet` to `/champions`. The app is a static export, so read the redirect and static-export docs in `node_modules/next/dist/docs/` first.
- `ENABLE_SV = false` in one place. Hide `TeraTypeSelect` in Champions.

### Phase 2: Regulation module and picker (R2, R3)
- `src/lib/regulation/`: `getActiveRegulation(now)` returns the newest regulation with `startsOn` ≤ today **that has data**; `useRegulationData()`; `isSpeciesLegal`, `getLegalMoves`, `getMegas`.
- Champions species, ability and move data come from the generated JSON. No PokeAPI data fetch at runtime.
- Picker: regulation species plus one row per Mega. Picking a Mega calls `setSpeciesAsMega`.
- Replace the hand-written Mega tables with generated data, keeping `getMegaForm`, `getCompatibleStones` and `isCompatible` signatures.
- Item list comes from the regulation, with only compatible stones.
- Switch sprites and update the CSP.

### Phase 3: Mega and ability flow (R7, R8, R9)
- `AbilitySelect`: read-only field when there is one ability (same size, no chevron). Show the Mega ability when Mega.
- `ItemSelect`: read-only stone chip with "Revert to base form" when Mega.
- `MegaEvolvePrompt` dialog, using the modal pattern in `share-modal.tsx` (focus trap, Esc). Remove the old toggle button.
- Store: add `setSpeciesAsMega`, `revertMega`; `setItem` clears `megaEvolved` for a non-matching item.
- Team warning for more than one Mega Stone holder.
- `team-codec` and `showdown-io` round-trip Mega slots, including "Charizard-Mega-Y" on import.

### Phase 4: Move data and legality (R4, R5, R6)
- Legal move list from the regulation learnset. `useMoves`, `MoveSummary` and the analytics panels read the same Champions data.
- Sort by `POKEMON_TYPES` order, then name.
- Illegal saved moves: flagged on the chip and the team card.

### Phase 5: Moves picker UI (R4)
- New `MovePicker` replaces the four `MoveSelect` fields, per §4.
- Store action `setMoves(index, moves[])`, padded to 4 entries.

### Phase 6: Saved data and templates
- On load, validate each slot: illegal species and moves are flagged; a mismatched Mega item clears `megaEvolved`.
- Fix the Champions templates found illegal in the audit below, after the user approves the replacements. Add a test that every Champions template is legal in the active regulation (species, ability, item, moves, no duplicate items).
- Fix or filter `META_THREATS` the same way.
- No `TeamSlot` shape change, so no schema bump.

### Phase 7: Verify and ship
- Unit and RTL tests for the regulation module, store actions, read-only fields, dialog and picker (order, 4-move limit, keyboard).
- Browser check at about 1440px and 360px: pick Mega Charizard Y; give Garchomp its stone and confirm; Gholdengo's ability is read-only; move list is ordered by type with Champions PP.
- `/code-review`, then merge to `main`. CI/CD deploys. No manual deploys.

### M-D (done 2026-12-05)
`@pkmn/mods` still had no M-D release three days into the regulation, so the generator now reads Pokémon Showdown directly:
1. `scripts/gen-champions-data.mjs` checks out `smogon/pokemon-showdown` at a pinned `SHOWDOWN_COMMIT` into `node_modules/.cache/pokemon-showdown`, builds it, and uses its `Dex`. `@pkmn/dex`, `@pkmn/data` and `@pkmn/mods` are gone; `@pkmn/img` stays for sprites.
2. Each regulation is a Showdown **format** (`gen9championsvgc2026regmd`, `…regmc`, `…regmb`). Its mod gives stats, learnsets and items, and its rule table gives the bans. Showdown runs M-C on the same `champions` mod as M-D with a banlist of the 24 new species, 8 items and 4 stones. So M-C keeps its roster but carries the v1.3 balance patch, which applies to every regulation.
3. The header has an M-D / M-C switch. M-D is the default; `?reg=m-c` and a remembered pick override it. A remembered pick is dropped once a newer regulation becomes the default. Share links carry `?reg=`. M-B is `retired`: still loadable, not offered.
4. Templates carry `regulation`. The M-C Regional teams show a "Reg M-C" tag while M-D is picked.

Next regulation: bump `SHOWDOWN_COMMIT`, add the format to the generator's `REGULATIONS` and to `src/data/champions/regulations.ts`, rerun, and mark the oldest one `retired`.

### Risks
| Risk | Mitigation |
|---|---|
| Showdown data can lag or change after a patch. | Data is pinned to one Showdown commit; the dataset tests check every patch note. |
| Mapping gaps between Showdown ids and the stored PokeAPI ids. | Generator fails on unmapped entries; tests cover all legal species. |
| Bundle size from learnsets. | One regulation per dynamic import, legal entries only. |
| New Mega data changes analytics output. | Snapshot tests for `getEffectiveSlot` before swapping. |
| Sprite hosts are third-party. | One resolved URL per entry; a broken image falls back to the slot placeholder. |

---

## 4. Moves picker design (Chrissie, v2 plus icon update)

Mockup (private): https://claude.ai/artifact/SrqMzq5odQEPUWxhriPfCW#artboard-MoveDropdown

**One multi-select "Moves" picker per Pokémon, up to 4.** Selection order fills slots 1–4; removing a move shifts the rest up.

### Field
- Label "Moves" (12px `#6e6e73`) with a "2/4" counter (Geist Mono 12) on the right.
- Box: min-height 48, padding 7px 8px, gap 6, wraps, white, radius 12, 1px `#e5e5ea`. Focus/open: 1px `#1d1d1f` plus 3px `rgba(29,29,31,.08)` ring.
- Chip: 32px, radius 10, `1.5px var(--type-<type>)` border, padding 0 4px 0 6px, gap 6: type icon, name (Space Grotesk 13/600), remove button (12px x, 24×24 target).
- Search input after the chips (flex 1, min 100px, 14px): "Search moves…", or "Add up to 4 moves" when empty.

### Desktop popover
- Field width, clamped to 360–420px; max height 420; radius 14; 1px `#e5e5ea`; shadow `0 12px 32px rgba(0,0,0,.10)`. Flips or shifts to stay in the viewport (by hand, or `@floating-ui/react-dom`; decide in Phase 5).
- Sticky column labels Cat / Pow / Acc / PP (Geist Mono 10), hairline `#f0f0f2`.
- Row 52px, radius 10, 4px inset, padding 0 12, gap 12: checkbox 18 (radius 5; unchecked 1.5px `#c7c7cc`, checked `#1d1d1f` with white check) · type icon 22 · line 1: name 14/600, category glyph (20), Pow (36), Acc (40), PP (30, muted), Mono 12 tabular right-aligned · line 2: effect 12 muted, ellipsis.
- Footer (`#fbfbfd`, top hairline): highlighted move name and full effect, up to 3 lines.
- Category glyphs, monochrome 14px: Physical = 8-point burst, Special = concentric circles, Status = half-filled circle.

### Phone (≤640px): bottom sheet
- 85vh, top radius 20, grabber 36×4, header "Moves 4/4" and "Done" (44px).
- Chips in a 2×2 grid (36px, remove target ≥32px), 40px search, then the list.
- Row min 60px: checkbox 20 (radius 6), type icon 26, name 15/600 with "Phys · 120 · 100", effect below. No PP, column labels or footer.
- Closed state shows the chips; tapping opens the sheet. Lock body scroll and size with `visualViewport`.

### Behaviour
- Click or Enter toggles a row; the list stays open and keeps the query and highlight. Close with Esc (first Esc clears the query), outside click, Tab or Done.
- At 4 picked: unpicked rows are disabled (opacity .4, skipped by arrows) with the notice "4 moves picked. Remove one to add another."
- Backspace on an empty query removes the last chip.
- Browsing order: type, then name (**R5; replaces the A–Z order in Chrissie's spec**).
- Search ranking: name starts-with, name contains, exact type name, effect text; within a rank, type then name.
- Keys: Up/Down, Home/End, PageUp/PageDown (7 rows), Enter, Esc.
- No match: `No moves match "xyz"` in a 52px row.
- Illegal moves (learnable in another regulation, not in this one) are hidden behind "N moves not legal in this regulation are hidden · Show". When shown: disabled, line 2 "Not legal in Reg M-C".
- Accuracy: number, "∞" for never-miss, "—" for status moves. Power null shows "—".
- No virtualisation (about 120 rows).

### Accessibility
- Input `role="combobox"` with `aria-expanded`, `aria-controls`, `aria-activedescendant`; listbox `aria-multiselectable`; options `aria-selected`; the checkbox is `aria-hidden`.
- Option name: "Heat Wave, Fire, Special, power 95, accuracy 90, 10 PP. Hits both foes, 10% chance to burn." Footer `aria-hidden`.
- Type icons: existing `<TypeIcon>`, with `title` in option rows; in chips the type goes in the chip's accessible text. Remove buttons: "Remove <move>". Count changes announced with `aria-live="polite"`.
- **Accepted:** white icons are below 3:1 on eight types (Electric 1.85, Ice 2.03, Fairy 2.32, Steel 2.38, Flying 2.50, Fighting 2.53, Rock 2.53, Bug 2.81). The type is also given in text.
