/**
 * Saved teams outlive regulations. Anything the active one doesn't allow is
 * flagged and kept; only a Mega Evolution that can't happen is switched off.
 */
import type { TeamSlot } from "@/types/team";
import { findMega, isSpeciesLegal, type RegulationDex } from "./index";

export interface SlotIssues {
  species: boolean;
  ability: boolean;
  item: boolean;
  /** Saved moves the species can't use. */
  moves: string[];
  any: boolean;
}

export const NO_ISSUES: SlotIssues = {
  species: false,
  ability: false,
  item: false,
  moves: [],
  any: false,
};

export function validateSlot(dex: RegulationDex, slot: TeamSlot): SlotIssues {
  const { speciesId, ability, item } = slot;
  if (speciesId === null) return NO_ISSUES;

  const species = dex.speciesById.get(speciesId);
  const illegalItem = item !== null && !dex.itemsBySlug.has(item);
  // An illegal species has no learnset or abilities to judge its build by.
  const illegalAbility =
    species !== undefined && ability !== null && !species.abilities.some((a) => a.slug === ability);
  const learnset = species && new Set(dex.learnsets[species.slug]);
  const moves = learnset
    ? slot.moves.filter((move): move is string => move !== null && !learnset.has(move))
    : [];

  return {
    species: !species,
    ability: illegalAbility,
    item: illegalItem,
    moves,
    any: !species || illegalAbility || illegalItem || moves.length > 0,
  };
}

/** The same slot object when nothing needs fixing. */
export function reconcileSlot(dex: RegulationDex, slot: TeamSlot): TeamSlot {
  const impossibleMega =
    slot.megaEvolved &&
    isSpeciesLegal(dex, slot.speciesId) &&
    !findMega(dex, slot.speciesId, slot.item);
  return impossibleMega ? { ...slot, megaEvolved: false } : slot;
}
