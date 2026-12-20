"use client";

import { useMemo } from "react";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { ReadOnlyField } from "@/components/ui/read-only-field";
import { useRegulationLabel } from "@/features/pokemon-data/hooks";
import { getAbilityDescription, notLegalAside } from "@/lib/regulation";
import { useRegulationData } from "@/lib/regulation/use-regulation-data";
import { useGameMode } from "@/store/game-mode-context";
import { humanizeSlug } from "@/lib/pokeapi/display";
import type { PokemonAbility } from "@/types/pokemon";

interface AbilitySelectProps {
  value: string | null;
  abilities: PokemonAbility[];
  onChange: (name: string | null) => void;
  /** The Mega's ability while Mega Evolved: it replaces the choice. */
  megaAbility?: { slug: string; name: string };
}

export function AbilitySelect({ value, abilities, onChange, megaAbility }: AbilitySelectProps) {
  const regulation = useRegulationLabel();
  // Descriptions come from the Champions regulation; Scarlet/Violet has none.
  const champions = useGameMode() === "champions";
  const regulationDex = useRegulationData().dex;
  const dex = champions ? regulationDex : undefined;
  const unknown = value !== null && !abilities.some((a) => a.name === value);

  const options = useMemo(
    () => [
      ...abilities.map((ability) => ({
        value: ability.name,
        label: `${ability.displayName}${ability.isHidden ? " (hidden)" : ""}`,
        hint: getAbilityDescription(dex, ability.name),
      })),
      // A saved ability this species can't have stays visible until replaced.
      ...(unknown && regulation
        ? [{ value, label: `${humanizeSlug(value)} (${notLegalAside(regulation)})`, disabled: true }]
        : []),
    ],
    [abilities, unknown, regulation, value, dex],
  );

  // No dropdown without a choice.
  const only = abilities.length === 1 && !unknown ? abilities[0] : undefined;
  const fixed = megaAbility ?? (only ? { slug: only.name, name: only.displayName } : undefined);
  // Why a fixed ability can't be changed.
  const fixedNote = megaAbility ? "Set by the Mega form" : "Its only ability";
  const description = getAbilityDescription(dex, fixed ? fixed.slug : value);

  return (
    <div className="flex flex-col gap-1.5">
      {fixed ? (
        <ReadOnlyField label="Ability" value={fixed.name} note={fixedNote} />
      ) : (
        <SearchableSelect
          label="Ability"
          clearable={false}
          value={value ?? ""}
          options={options}
          onChange={(next) => onChange(next || null)}
          disabled={abilities.length === 0}
        />
      )}
      {description ? (
        <p data-testid="ability-description" className="text-caption leading-snug text-fg-muted">
          {description}
        </p>
      ) : null}
    </div>
  );
}
