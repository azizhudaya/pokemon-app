import type { PokemonSpecies, PokemonType } from "@/types/pokemon";
import type { GameMode, TeamSlot } from "@/types/team";
import { getMegaForm, type MegaForm } from "./mega-forms";

/** The Mega form a slot is currently in, if it is Mega Evolved and can be. */
export function activeMega(slot: TeamSlot, gameMode: GameMode): MegaForm | undefined {
  return gameMode === "champions" && slot.megaEvolved && slot.item && slot.speciesId !== null
    ? getMegaForm(slot.speciesId, slot.item)
    : undefined;
}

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

  const mega = activeMega(slot, gameMode);
  if (!mega) return base;
  return {
    ...base,
    types: mega.types.filter((t): t is PokemonType => Boolean(t)),
    ability: mega.ability,
    speed: mega.baseStats.speed,
    megaEvolved: true,
  };
}
