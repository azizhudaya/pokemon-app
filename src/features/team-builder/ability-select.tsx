"use client";

import { useMemo } from "react";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { ReadOnlyField } from "@/components/ui/read-only-field";
import { useRegulationLabel } from "@/features/pokemon-data/hooks";
import { notLegalAside } from "@/lib/regulation";
import { humanizeSlug } from "@/lib/pokeapi/display";
import type { PokemonAbility } from "@/types/pokemon";

interface AbilitySelectProps {
  value: string | null;
  abilities: PokemonAbility[];
  onChange: (name: string | null) => void;
  /** Display name of the Mega's ability while Mega Evolved. */
  megaAbility?: string;
}

export function AbilitySelect({ value, abilities, onChange, megaAbility }: AbilitySelectProps) {
  const regulation = useRegulationLabel();
  const unknown = value !== null && !abilities.some((a) => a.name === value);

  const options = useMemo(
    () => [
      ...abilities.map((ability) => ({
        value: ability.name,
        label: `${ability.displayName}${ability.isHidden ? " (hidden)" : ""}`,
      })),
      // A saved ability this species can't have stays visible until replaced.
      ...(unknown && regulation
        ? [{ value, label: `${humanizeSlug(value)} (${notLegalAside(regulation)})`, disabled: true }]
        : []),
    ],
    [abilities, unknown, regulation, value],
  );

  // No dropdown without a choice.
  const only = abilities.length === 1 && !unknown ? abilities[0].displayName : undefined;
  if (megaAbility !== undefined) {
    return <ReadOnlyField label="Ability" value={megaAbility} note="Set by the Mega form" />;
  }
  if (only !== undefined) {
    return <ReadOnlyField label="Ability" value={only} note="Its only ability" />;
  }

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
