import { findMega } from "@/lib/regulation";
import { getLoadedRegulation } from "@/lib/regulation/use-regulation-data";
import type { BaseStats, PokemonType } from "@/types/pokemon";

export interface MegaForm {
  speciesId: number;
  megaStoneId: string;
  /** "Mega Charizard Y". */
  name: string;
  types: [PokemonType, PokemonType?];
  ability: string;
  abilityName: string;
  baseStats: BaseStats;
  spriteUrl: string;
}

/**
 * The Mega a species becomes with this stone in the active regulation.
 * `undefined` until the regulation data has loaded.
 */
export function getMegaForm(
  speciesId: number,
  megaStoneId: string,
): MegaForm | undefined {
  const dex = getLoadedRegulation();
  const mega = dex ? findMega(dex, speciesId, megaStoneId) : undefined;
  if (!mega) return undefined;
  const { name, types, ability, baseStats, spriteUrl } = mega;
  return {
    speciesId,
    megaStoneId,
    name,
    types: [types[0], types[1]],
    ability: ability.slug,
    abilityName: ability.name,
    baseStats,
    spriteUrl,
  };
}
