"use client";

import { useEffect } from "react";
import { useRosterSlot, useTeamStore } from "@/store/team-store";
import { useGameMode } from "@/store/game-mode-context";
import { useSpecies } from "@/features/pokemon-data/hooks";
import { isCompatible } from "@/lib/game-mode/mega-evolution-map";
import { getMegaForm } from "@/lib/game-mode/mega-forms";
import { CHAMPIONS_ITEMS } from "@/lib/game-mode/champions-items";
import { SV_ITEMS } from "@/lib/game-mode/sv-items";
import { humanizeSlug } from "@/lib/pokeapi/display";
import type { BaseStats, PokemonType } from "@/types/pokemon";

/** Gives a slot its species' first ability when none is set yet. */
export function useDefaultAbility(index: number) {
  const slot = useRosterSlot(index);
  const setAbility = useTeamStore((state) => state.setAbility);
  const species = useSpecies(slot.speciesId).data;
  const first = species?.abilities[0]?.name;
  useEffect(() => {
    if (slot.speciesId !== null && !slot.ability && first) setAbility(index, first);
  }, [index, slot.speciesId, slot.ability, first, setAbility]);
}

/**
 * Everything a read-only view of one team slot needs: the species, its
 * effective types and base stats (Mega form when active), and display names
 * for ability and item.
 */
export function useSlotDetails(index: number) {
  const slot = useRosterSlot(index);
  const gameMode = useGameMode();
  const speciesQuery = useSpecies(slot.speciesId);
  const species = speciesQuery.data;

  const megaForm =
    gameMode === "champions" &&
    slot.megaEvolved &&
    slot.item &&
    slot.speciesId !== null &&
    isCompatible(slot.item, slot.speciesId)
      ? getMegaForm(slot.speciesId, slot.item)
      : undefined;

  const types: PokemonType[] = megaForm
    ? megaForm.types.filter((t): t is PokemonType => t !== undefined)
    : species?.types ?? [];
  const baseStats: BaseStats | undefined = megaForm?.baseStats ?? species?.baseStats;

  const abilityName = megaForm
    ? humanizeSlug(megaForm.ability)
    : slot.ability
      ? species?.abilities.find((a) => a.name === slot.ability)?.displayName ?? humanizeSlug(slot.ability)
      : null;

  const items = gameMode === "champions" ? CHAMPIONS_ITEMS : SV_ITEMS;
  const itemName = slot.item
    ? items.find((i) => i.id === slot.item)?.displayName ?? humanizeSlug(slot.item)
    : null;

  const baseName = species?.displayName ?? (slot.speciesName ? humanizeSlug(slot.speciesName) : "");
  const suffix = megaForm?.megaStoneId.match(/-([xy])$/)?.[1].toUpperCase();
  const displayName = megaForm ? ["Mega", baseName, suffix].filter(Boolean).join(" ") : baseName;

  return { slot, gameMode, species, speciesQuery, isMega: Boolean(megaForm), displayName, types, baseStats, abilityName, itemName };
}
