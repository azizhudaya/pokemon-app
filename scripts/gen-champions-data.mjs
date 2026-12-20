#!/usr/bin/env node
// Builds the Champions datasets in src/data/champions/ from Pokémon Showdown
// data (@pkmn/*, pinned devDependencies; nothing from them ships to the
// client). PokeAPI is only used here, to keep the ids and slugs saved teams
// already store. The run fails on any entry it can't map or find a sprite for.
//
// Usage: npm run gen:champions
//
// When a new regulation ships: bump the pinned @pkmn versions, add it to
// REGULATIONS below and to src/data/champions/regulations.ts, then rerun.

import { mkdirSync, writeFileSync } from "node:fs";
import { Dex } from "@pkmn/dex";
import { Sprites } from "@pkmn/img";
import * as championsMC from "@pkmn/mods/champions";
import * as championsMB from "@pkmn/mods/championsregmb";

const OUT_DIR = new URL("../src/data/champions/", import.meta.url);

// Newest first: older mods inherit from "champions", so it has to load first.
const REGULATIONS = [
  { id: "m-c", mod: "champions", data: championsMC },
  { id: "m-b", mod: "championsregmb", data: championsMB },
];

/** Showdown names whose PokeAPI slug isn't just the slugified name. */
const POKEAPI_SLUGS = {
  Aegislash: "aegislash-shield",
  Basculegion: "basculegion-male",
  "Basculegion-F": "basculegion-female",
  Gourgeist: "gourgeist-average",
  Indeedee: "indeedee-male",
  "Indeedee-F": "indeedee-female",
  Lycanroc: "lycanroc-midday",
  Maushold: "maushold-family-of-three",
  Meowstic: "meowstic-male",
  "Meowstic-F": "meowstic-female",
  Mimikyu: "mimikyu-disguised",
  Morpeko: "morpeko-full-belly",
  Palafin: "palafin-zero",
  Pyroar: "pyroar-male",
  Squawkabilly: "squawkabilly-green-plumage",
  "Squawkabilly-Blue": "squawkabilly-blue-plumage",
  "Squawkabilly-White": "squawkabilly-white-plumage",
  "Squawkabilly-Yellow": "squawkabilly-yellow-plumage",
  "Tauros-Paldea-Aqua": "tauros-paldea-aqua-breed",
  "Tauros-Paldea-Blaze": "tauros-paldea-blaze-breed",
  "Tauros-Paldea-Combat": "tauros-paldea-combat-breed",
  Toxtricity: "toxtricity-amped",
};

/** Slugs PokeAPI doesn't have under this name (it still calls the Leek "stick"). */
const UNKNOWN_TO_POKEAPI = new Set(["leek"]);

/** Gender forms the games let you pick although Showdown lists only the other. */
const GENDER_VARIANTS = { "Meowstic-F": "Meowstic" };

/** The Champions engine caps base PP at 20, then derives the PP the game shows. */
const MAX_BASE_PP = 20;
const championsPP = (move) => {
  const base = Math.min(move.pp, MAX_BASE_PP);
  return move.noPPBoosts ? base : (base / 5 + 1) * 4;
};

const ITEM_ORDER = ["hold", "mega-stone", "berry"];

// Same rule as src/lib/slug.ts (the dataset test checks they agree).
const slugify = (name) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’.:%]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const fail = (message) => {
  throw new Error(message);
};

const pokeApiSlug = (showdownName) => POKEAPI_SLUGS[showdownName] ?? slugify(showdownName);

async function pokeApiIndex(kind) {
  const response = await fetch(`https://pokeapi.co/api/v2/${kind}?limit=5000`);
  if (!response.ok) fail(`PokeAPI ${kind} index: HTTP ${response.status}`);
  const { results } = await response.json();
  return new Map(results.map((r) => [r.name, Number(r.url.match(/\/(\d+)\/?$/)[1])]));
}

const spriteChecks = new Map();

/** True for 200, false for 404; anything else stops the run rather than guess. */
function spriteExists(url) {
  if (!spriteChecks.has(url)) {
    spriteChecks.set(
      url,
      fetch(url, { method: "HEAD" }).then((response) => {
        if (response.ok) return true;
        if (response.status === 404) return false;
        return fail(`sprite check ${url}: HTTP ${response.status}`);
      }),
    );
  }
  return spriteChecks.get(url);
}

/** gen5 pixel sprite from Showdown; PokeAPI's pixel sprite where that's missing. */
async function spriteUrl(showdownName, pokeapi) {
  const showdown = Sprites.getPokemon(showdownName, { gen: "gen5" }).url;
  if (await spriteExists(showdown)) return showdown;
  const id = pokeapi.pokemon.get(pokeApiSlug(showdownName));
  const fallback = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
  if (id && (await spriteExists(fallback))) return fallback;
  return fail(`no sprite for ${showdownName}`);
}

/** Runs `task` over `values`, a few at a time, keeping order. */
async function mapPool(values, task, size = 6) {
  const results = new Array(values.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < values.length) {
        const i = next++;
        results[i] = await task(values[i]);
      }
    }),
  );
  return results;
}

function knownSlug(index, name, kind) {
  const slug = slugify(name);
  if (!index.has(slug) && !UNKNOWN_TO_POKEAPI.has(slug)) fail(`unmapped ${kind}: ${name} (${slug})`);
  return slug;
}

const types = (species) => species.types.map((t) => t.toLowerCase());

const baseStats = ({ baseStats: s }) => ({
  hp: s.hp,
  attack: s.atk,
  defense: s.def,
  specialAttack: s.spa,
  specialDefense: s.spd,
  speed: s.spe,
});

function displayName(species) {
  if (!species.forme) return species.name;
  const forme = { F: "Female", M: "Male" }[species.forme] ?? species.forme.replaceAll("-", " ");
  return `${species.baseSpecies} ${forme}`;
}

function megaName(mega, base) {
  const label = base.forme === "F" ? displayName(base) : base.baseSpecies;
  const letter = mega.forme.match(/Mega-([XYZ])$/)?.[1];
  return ["Mega", label, letter].filter(Boolean).join(" ");
}

const isMega = (species) => /(^|-)Mega(-|$)/.test(species.forme);

async function buildRegulation({ id, mod, data }, pokeapi) {
  const dex = Dex.mod(mod, data);

  // Legal entries are the ones the regulation's format data lists. The dex alone
  // also reports cosmetic forms (Vivillon patterns, Alcremie creams) as legal.
  const listed = Object.entries(data.FormatsData)
    .filter(([, f]) => !f.isNonstandard && f.tier !== "Illegal")
    .map(([key]) => dex.species.get(key));
  const variants = Object.entries(GENDER_VARIANTS)
    .filter(([, of]) => listed.some((s) => s.name === of))
    .map(([name]) => dex.species.get(name));
  const bases = [...listed.filter((s) => !isMega(s)), ...variants].sort((a, b) => a.num - b.num);

  const species = await mapPool(bases, async (s) => {
    const slug = pokeApiSlug(s.name);
    const abilities = Object.entries(s.abilities).map(([key, name]) => ({
      slug: knownSlug(pokeapi.ability, name, "ability"),
      name,
      ...(key === "H" ? { hidden: true } : {}),
    }));
    return {
      id: pokeapi.pokemon.get(slug) ?? fail(`unmapped species: ${s.name} (${slug})`),
      slug,
      name: displayName(s),
      showdownName: s.name,
      dexNo: s.num,
      types: types(s),
      abilities: abilities.filter((a, i) => abilities.findIndex((b) => b.slug === a.slug) === i),
      baseStats: baseStats(s),
      spriteUrl: await spriteUrl(s.name, pokeapi),
      megas: [],
      ...(s.battleOnly ? { battleOnly: true } : {}),
      ...(GENDER_VARIANTS[s.name] ? { variantOf: pokeApiSlug(GENDER_VARIANTS[s.name]) } : {}),
    };
  });

  const items = dex.items
    .all()
    .filter((i) => i.exists && !i.isNonstandard)
    .map((i) => ({
      slug: knownSlug(pokeapi.item, i.name, "item"),
      name: i.name,
      category: i.megaStone ? "mega-stone" : i.name.endsWith(" Berry") ? "berry" : "hold",
    }))
    .sort(
      (a, b) =>
        ITEM_ORDER.indexOf(a.category) - ITEM_ORDER.indexOf(b.category) || a.name.localeCompare(b.name),
    );

  const megas = await mapPool(listed.filter(isMega), async (mega) => {
    const base = dex.species.get(mega.battleOnly);
    const stone = slugify(mega.requiredItem);
    if (!items.some((i) => i.slug === stone)) fail(`illegal stone for ${mega.name}: ${stone}`);
    const ability = mega.abilities[0];
    return {
      base: base.name,
      entry: {
        slug: slugify(mega.name),
        name: megaName(mega, base),
        showdownName: mega.name,
        stone,
        types: types(mega),
        ability: { slug: knownSlug(pokeapi.ability, ability, "ability"), name: ability },
        baseStats: baseStats(mega),
        spriteUrl: await spriteUrl(mega.name, pokeapi),
      },
    };
  });
  for (const { base, entry } of megas) {
    const owner = species.find((s) => s.showdownName === base) ?? fail(`no base species for ${entry.slug}`);
    owner.megas.push(entry);
  }

  const learnsets = {};
  for (const [i, s] of bases.entries()) {
    // Cosmetic and battle-only forms share the learnset of the form they come from.
    const parent = [s.changesFrom ?? s.baseSpecies].flat()[0];
    const learnset =
      (await dex.learnsets.get(s.id))?.learnset ??
      (await dex.learnsets.get(dex.species.get(parent).id))?.learnset;
    const moves = Object.keys(learnset ?? {})
      .map((key) => dex.moves.get(key))
      .filter((m) => m.exists && !m.isNonstandard)
      .map((m) => knownSlug(pokeapi.move, m.name, "move"))
      .sort();
    if (moves.length === 0) fail(`empty learnset: ${s.name}`);
    learnsets[species[i].slug] = moves;
  }

  return { id, dex, species, learnsets, items };
}

/** Moves a species can use in some other regulation, but not in this one. */
function removedMoves(regulation, others) {
  const removed = {};
  for (const { slug } of regulation.species) {
    const legal = new Set(regulation.learnsets[slug]);
    const elsewhere = others.flatMap((o) => o.learnsets[slug] ?? []).filter((m) => !legal.has(m));
    if (elsewhere.length > 0) removed[slug] = [...new Set(elsewhere)].sort();
  }
  return removed;
}

function moveList(dex, slugs) {
  const bySlug = new Map(dex.moves.all().map((m) => [slugify(m.name), m]));
  return [...slugs].sort().map((slug) => {
    const m = bySlug.get(slug) ?? fail(`unknown move: ${slug}`);
    return {
      slug,
      name: m.name,
      num: m.num,
      type: m.type.toLowerCase(),
      category: m.category.toLowerCase(),
      power: m.basePower > 0 ? m.basePower : null,
      accuracy: m.accuracy === true ? "never-miss" : m.accuracy,
      priority: m.priority,
      pp: championsPP(m),
      shortDesc: m.shortDesc || fail(`no description: ${slug}`),
    };
  });
}

/** Ability slug → one-line description, for every ability a species or Mega can have. */
function abilityDescriptions(dex, species) {
  const named = species.flatMap((s) => [...s.abilities, ...s.megas.map((m) => m.ability)]);
  const bySlug = new Map(named.map((a) => [a.slug, a.name]));
  return Object.fromEntries(
    [...bySlug]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([slug, name]) => {
        const ability = dex.abilities.get(name);
        return [slug, ability.shortDesc || ability.desc || fail(`no description: ${name}`)];
      }),
  );
}

// One record per line: readable diffs when a regulation changes, small on the wire.
const lines = (values) => `[\n${values.map((v) => JSON.stringify(v)).join(",\n")}\n]`;
const record = (value) =>
  `{\n${Object.entries(value)
    .map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`)
    .join(",\n")}\n}`;

const pokeapi = Object.fromEntries(
  await Promise.all(["pokemon", "move", "ability", "item"].map(async (k) => [k, await pokeApiIndex(k)])),
);

const built = [];
for (const regulation of REGULATIONS) built.push(await buildRegulation(regulation, pokeapi));

mkdirSync(OUT_DIR, { recursive: true });
for (const regulation of built) {
  const { id, dex, species, learnsets, items } = regulation;
  const removed = removedMoves(regulation, built.filter((o) => o !== regulation));
  const used = new Set([...Object.values(learnsets), ...Object.values(removed)].flat());
  const moves = moveList(dex, used);
  const abilities = abilityDescriptions(dex, species);

  writeFileSync(
    new URL(`reg-${id}.json`, OUT_DIR),
    `{\n"regulationId":${JSON.stringify(id)},\n"species":${lines(species)},\n` +
      `"learnsets":${record(learnsets)},\n"removedMoves":${record(removed)},\n"items":${lines(items)},\n` +
      `"abilities":${record(abilities)}\n}\n`,
  );
  writeFileSync(new URL(`moves-${id}.json`, OUT_DIR), `${lines(moves)}\n`);

  const megaCount = species.reduce((n, s) => n + s.megas.length, 0);
  console.error(
    `${id}: ${species.length} species, ${megaCount} Megas, ${items.length} items, ${moves.length} moves`,
  );
}
