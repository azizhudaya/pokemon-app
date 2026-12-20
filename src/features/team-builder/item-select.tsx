"use client";

import { useMemo } from "react";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { ReadOnlyField } from "@/components/ui/read-only-field";
import { useGameItems, useRegulationLabel } from "@/features/pokemon-data/hooks";
import { getCompatibleStones } from "@/lib/game-mode/mega-evolution-map";
import { notLegalAside } from "@/lib/regulation";
import { humanizeSlug } from "@/lib/pokeapi/display";

interface ItemSelectProps {
  value: string | null;
  speciesId?: number | null;
  onChange: (name: string | null) => void;
  /** Set while Mega Evolved: the stone is locked until the player reverts. */
  onRevert?: () => void;
  /** Set while the base form holds its stone. */
  onEvolve?: () => void;
}

export function ItemSelect({ value, speciesId, onChange, onRevert, onEvolve }: ItemSelectProps) {
  const items = useGameItems();
  const regulation = useRegulationLabel();
  const known = items.find((item) => item.id === value);
  const name = value ? (known?.displayName ?? humanizeSlug(value)) : "";

  const options = useMemo(() => {
    const compatibleStones =
      speciesId != null ? new Set(getCompatibleStones(speciesId)) : new Set<string>();
    const offered = items
      .filter((item) => item.category !== "mega-stone" || compatibleStones.has(item.id))
      .map((item) => ({ value: item.id, label: item.displayName }));

    // A saved item that isn't offered stays visible, flagged if the game lacks it.
    if (value && items.length > 0 && !offered.some((o) => o.value === value)) {
      offered.push({
        value,
        label: !known && regulation ? `${name} (${notLegalAside(regulation)})` : name,
      });
    }
    // Some PokéAPI-era item lists repeat an entry.
    const unique = new Map(offered.map((o) => [o.value, o]));
    return [{ value: "", label: "No item" }, ...unique.values()];
  }, [items, speciesId, value, known, name, regulation]);

  if (onRevert) {
    return (
      <ReadOnlyField
        label="Item"
        value={name}
        note="Locked while Mega Evolved"
        action={
          <button type="button" onClick={onRevert} className="btn self-start">
            Revert to base form
          </button>
        }
      />
    );
  }

  const field = (
    <SearchableSelect
      label="Item"
      value={value ?? ""}
      options={options}
      onChange={(next) => onChange(next || null)}
    />
  );
  // Same wrapper with or without the button, so the field never remounts.
  return (
    <div className="flex flex-col gap-1.5">
      {field}
      {onEvolve ? (
        <button type="button" onClick={onEvolve} className="btn self-start">
          Mega Evolve
        </button>
      ) : null}
    </div>
  );
}
