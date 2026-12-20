/**
 * Shape of the generated Champions datasets (scripts/gen-champions-data.mjs).
 * Every `slug` is the form the app saves; `name` is what people read.
 */
import type { BaseStats, DamageCategory, PokemonType } from "@/types/pokemon";

export interface NamedSlug {
  slug: string;
  name: string;
}

export interface RegulationAbility extends NamedSlug {
  hidden?: boolean;
}

export interface RegulationMega extends NamedSlug {
  /** Pokémon Showdown name, e.g. "Charizard-Mega-Y". */
  showdownName: string;
  /** Mega Stone item slug. */
  stone: string;
  types: PokemonType[];
  ability: NamedSlug;
  baseStats: BaseStats;
  spriteUrl: string;
}

export interface RegulationSpecies extends NamedSlug {
  /** PokeAPI Pokémon id: what a saved team stores as `speciesId`. */
  id: number;
  showdownName: string;
  dexNo: number;
  types: PokemonType[];
  abilities: RegulationAbility[];
  baseStats: BaseStats;
  spriteUrl: string;
  megas: RegulationMega[];
  /** A form that only appears mid-battle, so it can't be picked for a team. */
  battleOnly?: boolean;
  /** Set on a gender form Showdown doesn't list separately. */
  variantOf?: string;
}

export interface RegulationItem extends NamedSlug {
  category: "hold" | "berry" | "mega-stone";
}

export interface RegulationMove extends NamedSlug {
  /** National move number. */
  num: number;
  type: PokemonType;
  category: DamageCategory;
  power: number | null;
  accuracy: number | "never-miss" | null;
  priority: number;
  pp: number;
  shortDesc: string;
}

export interface RegulationData {
  regulationId: string;
  species: RegulationSpecies[];
  /** Species slug → legal move slugs. */
  learnsets: Record<string, string[]>;
  /** Species slug → moves it could use in another regulation, but not this one. */
  removedMoves: Record<string, string[]>;
  items: RegulationItem[];
  moves: RegulationMove[];
  /** Ability slug → one-line description (Showdown's shortDesc). */
  abilities: Record<string, string>;
}
