"use client";

import { useEffect, useMemo } from "react";
import { SearchableSelect } from "@/components/ui/searchable-select";
import type { PokemonAbility } from "@/types/pokemon";

interface AbilitySelectProps {
  value: string | null;
  abilities: PokemonAbility[];
  onChange: (name: string | null) => void;
}

export function AbilitySelect({ value, abilities, onChange }: AbilitySelectProps) {
  // Every Pokémon has an ability: default to its first one.
  useEffect(() => {
    if (abilities.length > 0 && !value) {
      onChange(abilities[0].name);
    }
  }, [abilities, value, onChange]);

  const options = useMemo(() => [
    ...abilities.map((ability) => ({
      value: ability.name,
      label: `${ability.displayName}${ability.isHidden ? " (hidden)" : ""}`,
    })),
  ], [abilities]);

  return (
    <SearchableSelect
      label="Ability"
      clearable={false}
      value={value ?? ""}
      options={options}
      onChange={(next) => onChange(next || null)}
      disabled={abilities.length === 0}
    />
  );
}
