export const POKEMON_TYPES = [
  "normal",
  "fire",
  "water",
  "electric",
  "grass",
  "ice",
  "fighting",
  "poison",
  "ground",
  "flying",
  "psychic",
  "bug",
  "rock",
  "ghost",
  "dragon",
  "dark",
  "steel",
  "fairy",
] as const;

export type PokemonType = (typeof POKEMON_TYPES)[number];

export type DamageCategory = "physical" | "special" | "status";

export interface BaseStats {
  hp: number;
  attack: number;
  defense: number;
  specialAttack: number;
  specialDefense: number;
  speed: number;
}

export type StatKey = keyof BaseStats;

export interface MoveInfo {
  id: number;
  name: string;
  displayName: string;
  type: PokemonType;
  category: DamageCategory;
  power: number | null;
  accuracy: number | "never-miss" | null;
  priority: number;
  pp: number;
  /** One-line effect (Champions data only). */
  shortDesc?: string;
}

export interface PokemonAbility {
  name: string;
  displayName: string;
  isHidden: boolean;
}

export interface PokemonSpecies {
  id: number;
  name: string;
  displayName: string;
  /** National Dex number, when it differs from `id` for forms. */
  dexNo?: number;
  types: PokemonType[];
  abilities: PokemonAbility[];
  baseStats: BaseStats;
  spriteUrl: string | null;
  moves: MoveRef[];
}

export interface MoveRef {
  name: string;
  /** PokeAPI resource URL (Scarlet & Violet data only). */
  url?: string;
}

export interface PokemonIndexEntry {
  id: number;
  name: string;
  displayName: string;
}
