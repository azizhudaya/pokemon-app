"use client";

import { useEffect } from "react";
import { useRosterSlot, useTeamStore } from "@/store/team-store";
import { useGameMode } from "@/store/game-mode-context";
import { useGameItems, useRegulationLabel, useSpecies } from "@/features/pokemon-data/hooks";
import { useRegulationData } from "@/lib/regulation/use-regulation-data";
import { NO_ISSUES, validateSlot } from "@/lib/regulation/validate";
import { activeMega } from "@/lib/game-mode/effective-slot";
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
 * Everything a view of one team slot needs: the species, its effective types,
 * base stats and sprite (Mega form when active), display names for the
 * Pokémon, ability and item, and what the regulation doesn't allow.
 */
export function useSlotDetails(index: number) {
  const slot = useRosterSlot(index);
  const gameMode = useGameMode();
  const speciesQuery = useSpecies(slot.speciesId);
  const species = speciesQuery.data;
  const items = useGameItems();
  const dex = useRegulationData().dex;
  const regulationLabel = useRegulationLabel();
  const issues = gameMode === "champions" && dex ? validateSlot(dex, slot) : NO_ISSUES;

  const megaForm = activeMega(slot, gameMode);

  const types: PokemonType[] = megaForm
    ? megaForm.types.filter((t): t is PokemonType => t !== undefined)
    : species?.types ?? [];
  const baseStats: BaseStats | undefined = megaForm?.baseStats ?? species?.baseStats;
  const spriteUrl = megaForm?.spriteUrl ?? species?.spriteUrl;

  const abilityName = megaForm
    ? megaForm.abilityName
    : slot.ability
      ? species?.abilities.find((a) => a.name === slot.ability)?.displayName ?? humanizeSlug(slot.ability)
      : null;

  const itemName = slot.item
    ? items.find((i) => i.id === slot.item)?.displayName ?? humanizeSlug(slot.item)
    : null;

  const displayName =
    megaForm?.name ?? species?.displayName ?? (slot.speciesName ? humanizeSlug(slot.speciesName) : "");

  return {
    slot,
    gameMode,
    species,
    speciesQuery,
    megaForm,
    displayName,
    types,
    baseStats,
    spriteUrl,
    abilityName,
    itemName,
    issues,
    regulationLabel,
  };
}

export type SlotDetails = ReturnType<typeof useSlotDetails>;
