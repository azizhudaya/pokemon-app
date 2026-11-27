import type { PokemonSpecies, PokemonType } from "@/types/pokemon";
import type { GameMode, TeamSlot } from "@/types/team";
import { getMegaForm } from "./mega-forms";
import { isCompatible } from "./mega-evolution-map";

export interface EffectiveSlot {
  speciesId: number;
  types: PokemonType[];
  ability: string | null;
  speed: number;
  megaEvolved: boolean;
}

export function getEffectiveSlot(
  slot: TeamSlot,
  species: PokemonSpecies,
  gameMode: GameMode,
): EffectiveSlot {
  const base: EffectiveSlot = {
    speciesId: species.id,
    types: species.types,
    ability: slot.ability,
    speed: species.baseStats.speed,
    megaEvolved: false,
  };

  if (
    gameMode === "champions" &&
    slot.megaEvolved &&
    slot.item &&
    slot.speciesId !== null &&
    isCompatible(slot.item, slot.speciesId)
  ) {
    const mega = getMegaForm(slot.speciesId, slot.item);
    if (mega) {
      return {
        ...base,
        types: mega.types.filter((t): t is PokemonType => Boolean(t)),
        ability: mega.ability,
        speed: mega.baseStats.speed,
        megaEvolved: true,
      };
    }
  }

  return base;
}
