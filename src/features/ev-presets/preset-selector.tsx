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
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="label-strong">EV PRESET</span>
        <span className="label mono text-fg-muted">
          {slot.nature.toUpperCase()} · L{slot.level}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {EV_PRESETS.map((preset) => {
          const active = slot.evPresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                setEVPreset(slotIndex, {
                  id: preset.id,
                  nature: preset.nature,
                  evs: preset.evs,
                })
              }
              className={`label tracking-wider text-left px-2 py-1.5 border transition-colors ${
                active
                  ? "border-accent/60 text-accent bg-accent/10"
                  : "border-hairline text-fg-dim hover:text-fg hover:border-hairline-strong"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="mono text-[12px]">{preset.label.toUpperCase()}</span>
                {active ? <span className="text-[11px]">◉</span> : null}
              </div>
            </button>
          );
        })}
      </div>
      <div className="mono text-[12px] text-fg-dim grid grid-cols-3 gap-x-3 gap-y-0.5 pt-1 border-t border-hairline">
        <div className="col-span-3 flex items-center justify-between mb-0.5">
          <span className="label-strong text-fg-muted">BASE</span>
          {finalStats ? <span className="label-strong text-fg-muted">FINAL</span> : null}
        </div>
        <BaseRow label="HP"  base={baseStats.hp}            final={finalStats?.hp} />
        <BaseRow label="ATK" base={baseStats.attack}        final={finalStats?.attack} />
        <BaseRow label="DEF" base={baseStats.defense}       final={finalStats?.defense} />
        <BaseRow label="SPA" base={baseStats.specialAttack} final={finalStats?.specialAttack} />
        <BaseRow label="SPD" base={baseStats.specialDefense}final={finalStats?.specialDefense} />
        <BaseRow label="SPE" base={baseStats.speed}         final={finalStats?.speed} />
      </div>
    </div>
  );
}

function BaseRow({ label, base, final }: { label: string; base: number; final?: number }) {
  return (
    <div className="flex items-center justify-between col-span-3">
      <span className="text-fg-muted w-8">{label}</span>
      <span className="text-fg-dim tabular-nums w-8 text-right">{base}</span>
      {final !== undefined ? (
        <>
          <span className="text-fg-muted px-1">→</span>
          <span className="text-fg tabular-nums w-8 text-right">{final}</span>
        </>
      ) : (
        <span className="w-16" />
      )}
    </div>
  );
}
