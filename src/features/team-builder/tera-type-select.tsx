"use client";

import { useMemo } from "react";
import { POKEMON_TYPES, type PokemonType } from "@/types/pokemon";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useGameMode } from "@/store/game-mode-context";

interface TeraTypeSelectProps {
  value: PokemonType | null;
  onChange: (type: PokemonType | null) => void;
}

export function TeraTypeSelect({ value, onChange }: TeraTypeSelectProps) {
  const gameMode = useGameMode();

  const options = useMemo(() => [
    { value: "", label: "— None —" },
    ...POKEMON_TYPES.map((type) => ({ value: type, label: type })),
  ], []);

  if (gameMode === "champions") return null;

  return (
    <SearchableSelect
      label="TERA TYPE"
      value={value ?? ""}
      options={options}
      onChange={(next) => onChange((next || null) as PokemonType | null)}
    />
  );
}
