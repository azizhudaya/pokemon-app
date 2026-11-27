"use client";

import { useMemo } from "react";
import { POKEMON_TYPES, type PokemonType } from "@/types/pokemon";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useGameMode } from "@/store/game-mode-context";
import { TypeIcon } from "@/components/ui/type-icon";

interface TeraTypeSelectProps {
  value: PokemonType | null;
  onChange: (type: PokemonType | null) => void;
}

export function TeraTypeSelect({ value, onChange }: TeraTypeSelectProps) {
  const gameMode = useGameMode();

  const options = useMemo(() => [
    { value: "", label: "No Tera type" },
    ...POKEMON_TYPES.map((type) => ({ value: type, label: type[0].toUpperCase() + type.slice(1) })),
  ], []);

  if (gameMode === "champions") return null;

  return (
    <SearchableSelect
      label="Tera type"
      value={value ?? ""}
      options={options}
      onChange={(next) => onChange((next || null) as PokemonType | null)}
      leading={value ? <TypeIcon type={value} size={18} /> : undefined}
    />
  );
}
