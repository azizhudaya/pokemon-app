"use client";

import { useMemo } from "react";
import { useTeamStore, useRosterSlot } from "@/store/team-store";
import { useGameMode } from "@/store/game-mode-context";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { natureMultiplierFor } from "@/lib/stat-calc";
import { statSystemFor, totalPoints } from "@/lib/stat-system";
import { presetsFor } from "./presets";
import type { BaseStats, StatKey } from "@/types/pokemon";
import type { Nature } from "@/types/team";

interface StatEditorProps {
  slotIndex: number;
  baseStats: BaseStats;
}

const STATS: { key: StatKey; label: string; short: string }[] = [
  { key: "hp", label: "HP", short: "HP" },
  { key: "attack", label: "Attack", short: "Atk" },
  { key: "defense", label: "Defense", short: "Def" },
  { key: "specialAttack", label: "Sp. Atk", short: "SpA" },
  { key: "specialDefense", label: "Sp. Def", short: "SpD" },
  { key: "speed", label: "Speed", short: "Spe" },
];

const NATURES: Nature[] = [
  "Hardy", "Adamant", "Jolly", "Brave", "Modest", "Timid", "Quiet",
  "Bold", "Impish", "Relaxed", "Calm", "Careful", "Sassy",
];

function natureLabel(nature: Nature): string {
  const up = STATS.find((s) => s.key !== "hp" && natureMultiplierFor(nature, s.key) > 1);
  const down = STATS.find((s) => s.key !== "hp" && natureMultiplierFor(nature, s.key) < 1);
  return up && down ? `${nature} (+${up.short}, −${down.short})` : `${nature} (no change)`;
}

/**
 * Stat training for one Pokémon. Champions spends stat points (0–32 each,
 * 66 total); Scarlet & Violet spends EVs (0–252 each, 510 total).
 */
export function StatEditor({ slotIndex, baseStats }: StatEditorProps) {
  const slot = useRosterSlot(slotIndex);
  const gameMode = useGameMode();
  const setEVPreset = useTeamStore((state) => state.setEVPreset);
  const setStatPoints = useTeamStore((state) => state.setStatPoints);
  const setNature = useTeamStore((state) => state.setNature);

  const system = statSystemFor(gameMode);
  const presets = presetsFor(gameMode);
  const used = totalPoints(slot.evs);
  const left = system.totalMax - used;
  const finals = useMemo(
    () => system.compute(baseStats, slot.evs, slot.nature, slot.level),
    [system, baseStats, slot.evs, slot.nature, slot.level],
  );

  const natureOptions = useMemo(() => NATURES.map((n) => ({ value: n, label: natureLabel(n) })), []);

  const setPoint = (key: StatKey, raw: number) => {
    const others = used - slot.evs[key];
    const cap = Math.min(system.perStatMax, system.totalMax - others);
    const value = Math.max(0, Math.min(cap, Math.round(raw / system.step) * system.step));
    if (value !== slot.evs[key]) setStatPoints(slotIndex, { ...slot.evs, [key]: value });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="label">{system.kind === "sp" ? "Stat points" : "EVs"}</span>
        <span className="text-caption text-fg-muted">
          <span className={`mono ${left === 0 ? "text-fg" : ""}`}>{left}</span> of{" "}
          <span className="mono">{system.totalMax}</span> left
          {system.kind === "sp" ? ", up to 32 per stat" : ", up to 252 per stat"}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick spreads">
        {presets.map((preset) => {
          const active = slot.evPresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              title={preset.description}
              onClick={() => setEVPreset(slotIndex, { id: preset.id, nature: preset.nature, evs: preset.evs })}
              className={`btn py-1 ${active ? "border-fg bg-fg text-panel hover:border-fg" : ""}`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="max-w-xs">
        <SearchableSelect
          label="Nature"
          value={slot.nature}
          options={natureOptions}
          onChange={(next) => next && setNature(slotIndex, next as Nature)}
        />
      </div>

      <table className="w-full text-sm">
        <thead>
          <tr className="text-caption text-fg-muted">
            <th scope="col" className="pb-1 text-left font-medium">Stat</th>
            <th scope="col" className="pb-1 text-right font-medium">Base</th>
            <th scope="col" className="pb-1 pl-4 text-left font-medium">{system.unit}</th>
            <th scope="col" className="pb-1 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody>
          {STATS.map(({ key, label }) => {
            const mult = key === "hp" ? 1 : natureMultiplierFor(slot.nature, key);
            const value = slot.evs[key];
            return (
              <tr key={key} className="border-t border-hairline">
                <th scope="row" className="py-1.5 text-left font-normal text-fg-dim">
                  {label}
                  {mult > 1 ? <span className="ml-1 text-alert" title="Raised by nature">↑</span> : null}
                  {mult < 1 ? <span className="ml-1 text-info" title="Lowered by nature">↓</span> : null}
                </th>
                <td className="mono py-1.5 text-right text-fg-muted">{baseStats[key]}</td>
                <td className="py-1.5 pl-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={system.perStatMax}
                      step={system.step}
                      value={value}
                      onChange={(e) => setPoint(key, Number(e.target.value))}
                      aria-label={`${label} ${system.unit}`}
                      className="range min-w-0 flex-1"
                      style={{ "--range-fill": `${(value / system.perStatMax) * 100}%` } as React.CSSProperties}
                    />
                    <input
                      type="number"
                      min={0}
                      max={system.perStatMax}
                      step={system.step}
                      value={value}
                      onChange={(e) => setPoint(key, Number(e.target.value))}
                      aria-label={`${label} ${system.unit}, exact value`}
                      className="field mono w-14 px-2 py-1 text-right text-caption"
                    />
                  </div>
                </td>
                <td className="mono py-1.5 text-right font-medium text-fg">{finals[key]}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
