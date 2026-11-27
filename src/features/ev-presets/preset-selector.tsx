"use client";

import { useMemo } from "react";
import { useTeamStore, useRosterSlot } from "@/store/team-store";
import { useSpecies } from "@/features/pokemon-data/hooks";
import { computeFinalStats } from "@/lib/stat-calc";
import { EV_PRESETS } from "./presets";
import type { BaseStats } from "@/types/pokemon";

interface PresetSelectorProps {
  slotIndex: number;
  baseStats: BaseStats;
}

const STAT_ROWS: { key: keyof BaseStats; label: string }[] = [
  { key: "hp", label: "HP" },
  { key: "attack", label: "Attack" },
  { key: "defense", label: "Defense" },
  { key: "specialAttack", label: "Sp. Atk" },
  { key: "specialDefense", label: "Sp. Def" },
  { key: "speed", label: "Speed" },
];

export function PresetSelector({ slotIndex, baseStats }: PresetSelectorProps) {
  const slot = useRosterSlot(slotIndex);
  const setEVPreset = useTeamStore((state) => state.setEVPreset);
  const speciesQuery = useSpecies(slot.speciesId);
  const species = speciesQuery.data;

  const finalStats = useMemo(() => {
    if (!species) return null;
    return computeFinalStats(baseStats, slot.evs, slot.nature, slot.level);
  }, [baseStats, slot.evs, slot.nature, slot.level, species]);

  if (!species) return null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="label">EV spread</span>
        <span className="text-caption text-fg-muted">
          {slot.nature} nature, level <span className="mono">{slot.level}</span>
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="EV spread">
        {EV_PRESETS.map((preset) => {
          const active = slot.evPresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              onClick={() =>
                setEVPreset(slotIndex, {
                  id: preset.id,
                  nature: preset.nature,
                  evs: preset.evs,
                })
              }
              className={`btn py-1 ${active ? "border-fg bg-fg text-panel hover:border-fg" : ""}`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
      <table className="w-full text-caption">
        <thead>
          <tr className="text-fg-muted">
            <th scope="col" className="py-1 text-left font-medium">Stat</th>
            <th scope="col" className="py-1 text-right font-medium">Base</th>
            {finalStats ? <th scope="col" className="py-1 text-right font-medium">At level {slot.level}</th> : null}
          </tr>
        </thead>
        <tbody className="mono">
          {STAT_ROWS.map(({ key, label }) => (
            <tr key={key} className="border-t border-hairline">
              <th scope="row" className="py-1 text-left font-sans font-normal text-fg-dim">{label}</th>
              <td className="py-1 text-right text-fg-dim">{baseStats[key]}</td>
              {finalStats ? <td className="py-1 text-right font-medium text-fg">{finalStats[key]}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
