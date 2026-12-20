/**
 * The active Champions regulation and questions about it: which species, moves,
 * items and Megas are legal. Reads only the generated datasets.
 */
import { REGULATIONS, type RegulationInfo } from "@/data/champions/regulations";
import { POKEMON_TYPES, type MoveInfo, type PokemonSpecies } from "@/types/pokemon";
import type { RegulationData, RegulationItem, RegulationMega, RegulationSpecies } from "./types";

export type LoadableRegulation = RegulationInfo & Required<Pick<RegulationInfo, "load">>;

/** A loaded regulation, indexed for lookups and mapped to the app's shapes. */
export interface RegulationDex {
  info: RegulationInfo;
  species: readonly RegulationSpecies[];
  speciesById: ReadonlyMap<number, RegulationSpecies>;
  items: readonly RegulationItem[];
  itemsBySlug: ReadonlyMap<string, RegulationItem>;
  /** Every move any regulation lets a species use, by slug. */
  moves: ReadonlyMap<string, MoveInfo>;
  pokemon: ReadonlyMap<number, PokemonSpecies>;
  learnsets: RegulationData["learnsets"];
  removedMoves: RegulationData["removedMoves"];
  /** Ability slug → one-line description. */
  abilityDescriptions: ReadonlyMap<string, string>;
}

/** `YYYY-MM-DD` in the visitor's time zone. */
function dayOf(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * The newest regulation with data that has started. Before any has started, the
 * oldest one with data.
 */
export function getActiveRegulation(
  now: Date = new Date(),
  regulations: readonly RegulationInfo[] = REGULATIONS,
): LoadableRegulation {
  const loadable = regulations
    .filter((r): r is LoadableRegulation => Boolean(r.load))
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn));
  const today = dayOf(now);
  return loadable.filter((r) => r.startsOn <= today).at(-1) ?? loadable[0];
}

/** A regulation with data, by id. */
export function findRegulation(
  id: string | null | undefined,
  regulations: readonly RegulationInfo[] = REGULATIONS,
): LoadableRegulation | undefined {
  return regulations.find((r): r is LoadableRegulation => r.id === id && Boolean(r.load));
}

/**
 * The regulations a player can pick, newest first: the active one plus older
 * ones still played somewhere.
 */
export function selectableRegulations(
  now: Date = new Date(),
  regulations: readonly RegulationInfo[] = REGULATIONS,
): LoadableRegulation[] {
  const active = getActiveRegulation(now, regulations);
  return regulations
    .filter((r): r is LoadableRegulation => Boolean(r.load) && !r.retired && r.startsOn <= active.startsOn)
    .sort((a, b) => b.startsOn.localeCompare(a.startsOn));
}

export function createRegulationDex(info: RegulationInfo, data: RegulationData): RegulationDex {
  const moves = new Map<string, MoveInfo>(
    data.moves.map(({ slug, name, num, ...move }) => [
      slug,
      { ...move, id: num, name: slug, displayName: name },
    ]),
  );
  const pokemon = new Map<number, PokemonSpecies>(
    data.species.map((s) => [
      s.id,
      {
        id: s.id,
        name: s.slug,
        displayName: s.name,
        dexNo: s.dexNo,
        types: s.types,
        abilities: s.abilities.map((a) => ({
          name: a.slug,
          displayName: a.name,
          isHidden: Boolean(a.hidden),
        })),
        baseStats: s.baseStats,
        spriteUrl: s.spriteUrl,
        moves: data.learnsets[s.slug].map((name) => ({ name })),
      },
    ]),
  );
  return {
    info,
    species: data.species,
    speciesById: new Map(data.species.map((s) => [s.id, s])),
    items: data.items,
    itemsBySlug: new Map(data.items.map((i) => [i.slug, i])),
    moves,
    pokemon,
    learnsets: data.learnsets,
    removedMoves: data.removedMoves,
    abilityDescriptions: new Map(Object.entries(data.abilities ?? {})),
  };
}

/** What an ability does in one line, or undefined if the regulation doesn't know it. */
export function getAbilityDescription(
  dex: RegulationDex | null | undefined,
  slug: string | null,
): string | undefined {
  return slug && dex ? dex.abilityDescriptions.get(slug) : undefined;
}

/** The same note as it reads inside a sentence. */
export function notLegalAside(regulationLabel: string): string {
  return `not legal in ${regulationLabel}`;
}

/** Shown next to anything saved that the regulation doesn't allow. */
export function notLegalNote(regulationLabel: string): string {
  const aside = notLegalAside(regulationLabel);
  return aside.charAt(0).toUpperCase() + aside.slice(1);
}

export async function loadRegulation(regulation: LoadableRegulation): Promise<RegulationDex> {
  return createRegulationDex(regulation, await regulation.load());
}

export function isSpeciesLegal(dex: RegulationDex, speciesId: number | null): boolean {
  return speciesId !== null && dex.speciesById.has(speciesId);
}

export function getSpecies(dex: RegulationDex, speciesId: number): PokemonSpecies | undefined {
  return dex.pokemon.get(speciesId);
}

/** Browsing order for moves: by type (Normal → Fairy), then name. */
export function compareMoves(a: MoveInfo, b: MoveInfo): number {
  return (
    POKEMON_TYPES.indexOf(a.type) - POKEMON_TYPES.indexOf(b.type) ||
    a.displayName.localeCompare(b.displayName)
  );
}

function movesFrom(
  dex: RegulationDex,
  lists: Record<string, string[]>,
  speciesId: number | null,
): MoveInfo[] {
  const species = speciesId === null ? undefined : dex.speciesById.get(speciesId);
  if (!species) return [];
  return (lists[species.slug] ?? [])
    .map((slug) => dex.moves.get(slug))
    .filter((move): move is MoveInfo => Boolean(move))
    .sort(compareMoves);
}

/** The moves a species may use in this regulation, in browsing order. */
export function getLegalMoves(dex: RegulationDex, speciesId: number | null): MoveInfo[] {
  return movesFrom(dex, dex.learnsets, speciesId);
}

/** Moves the species can use in another regulation, but not in this one. */
export function getRemovedMoves(dex: RegulationDex, speciesId: number | null): MoveInfo[] {
  return movesFrom(dex, dex.removedMoves, speciesId);
}

export function getMegas(dex: RegulationDex, speciesId: number | null): RegulationMega[] {
  return speciesId === null ? [] : (dex.speciesById.get(speciesId)?.megas ?? []);
}

/** The Mega a species becomes with this stone, if the regulation has it. */
export function findMega(
  dex: RegulationDex,
  speciesId: number | null,
  stone: string | null,
): RegulationMega | undefined {
  return getMegas(dex, speciesId).find((mega) => mega.stone === stone);
}

export function isMegaStone(dex: RegulationDex, item: string | null): boolean {
  return item !== null && dex.itemsBySlug.get(item)?.category === "mega-stone";
}
