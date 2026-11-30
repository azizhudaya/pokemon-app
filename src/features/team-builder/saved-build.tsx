"use client";

import { ReadOnlyField } from "@/components/ui/read-only-field";
import { useMoves } from "@/features/pokemon-data/hooks";
import { humanizeSlug } from "@/lib/pokeapi/display";
import { pickedMoves } from "@/store/team-store";
import type { SlotDetails } from "./use-slot-details";

/** What was saved for a Pokémon the regulation doesn't allow: shown, not editable. */
export function SavedBuild({ details }: { details: SlotDetails }) {
  const { slot, abilityName, itemName } = details;
  const saved = pickedMoves(slot);
  const moves = useMoves(saved);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <ReadOnlyField label="Ability" value={abilityName ?? "None"} />
      <ReadOnlyField label="Item" value={itemName ?? "None"} />
      <div className="sm:col-span-2">
        <ReadOnlyField
          label="Moves"
          value={saved.map((m, i) => moves[i]?.data?.displayName ?? humanizeSlug(m)).join(", ")}
        />
      </div>
    </div>
  );
}
