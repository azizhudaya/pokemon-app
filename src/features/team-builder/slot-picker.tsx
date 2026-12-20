"use client";

import { useMemo } from "react";
import { usePickerEntries } from "@/features/pokemon-data/hooks";
import { useTeamStore } from "@/store/team-store";
import { PokemonPickerDialog, type PickedPokemon } from "./pokemon-picker";
import { useSlotDetails } from "./use-slot-details";

interface SlotPickerProps {
  index: number;
  /** The dialog should go away: a pick was made, or it was dismissed. */
  onDone: () => void;
  /** After a pick only, e.g. to open the slot's editor. */
  onPicked?: () => void;
}

/** Fills or replaces one slot's Pokémon. */
export function SlotPicker({ index, onDone, onPicked }: SlotPickerProps) {
  const { slot, displayName, megaForm } = useSlotDetails(index);
  const roster = useTeamStore((state) => state.roster);
  const { entries } = usePickerEntries();
  const setSpecies = useTeamStore((state) => state.setSpecies);
  const setSpeciesAsMega = useTeamStore((state) => state.setSpeciesAsMega);

  const current: PickedPokemon | null =
    slot.speciesId !== null && slot.speciesName !== null
      ? { id: slot.speciesId, name: slot.speciesName, megaStone: megaForm?.megaStoneId }
      : null;

  // The species clause counts Pokédex numbers, so a Mega or another form of a
  // Pokémon already on the team is taken too. This slot's own Pokémon is not.
  const taken = useMemo(() => {
    const dexNoById = new Map(entries.filter((e) => !e.megaStone).map((e) => [e.id, e.dexNo]));
    const numbers = new Set<number>();
    roster.forEach((other, i) => {
      const dexNo = i !== index && other.speciesId !== null ? dexNoById.get(other.speciesId) : undefined;
      if (dexNo !== undefined) numbers.add(dexNo);
    });
    return numbers;
  }, [entries, roster, index]);

  const pick = (picked: PickedPokemon) => {
    // The same Pokémon again keeps its build.
    const same = current !== null && current.id === picked.id && current.megaStone === picked.megaStone;
    if (!same) {
      if (picked.megaStone) setSpeciesAsMega(index, picked, picked.megaStone);
      else setSpecies(index, picked);
    }
    onDone();
    onPicked?.();
  };

  return (
    <PokemonPickerDialog
      title={current ? `Replace ${displayName}` : "Add a Pokémon"}
      current={current}
      taken={taken}
      onPick={pick}
      onClose={onDone}
    />
  );
}
