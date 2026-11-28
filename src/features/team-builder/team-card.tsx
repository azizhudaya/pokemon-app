"use client";

import { Plus } from "lucide-react";
import { useMoves } from "@/features/pokemon-data/hooks";
import { TypeIcon, typeColorVar } from "@/components/ui/type-icon";
import { humanizeSlug } from "@/lib/pokeapi/display";
import { natureMultiplierFor } from "@/lib/stat-calc";
import { statSystemFor } from "@/lib/stat-system";
import type { RosterView } from "@/store/ui-store";
import type { StatKey } from "@/types/pokemon";
import { useSlotDetails } from "./use-slot-details";

interface TeamCardProps {
  index: number;
  view: RosterView;
  onEdit: (index: number) => void;
}

/** Stat rows laid out like the in-game team screen: two columns of three. */
const STAT_LAYOUT: { key: StatKey; label: string }[] = [
  { key: "hp", label: "HP" },
  { key: "specialAttack", label: "Sp. Atk" },
  { key: "attack", label: "Attack" },
  { key: "specialDefense", label: "Sp. Def" },
  { key: "defense", label: "Defense" },
  { key: "speed", label: "Speed" },
];

export function TeamCard({ index, view, onEdit }: TeamCardProps) {
  const details = useSlotDetails(index);
  const { slot, species, types } = details;

  if (slot.speciesId === null) {
    return (
      <button
        type="button"
        onClick={() => onEdit(index)}
        className="flex min-h-[148px] items-center justify-center gap-2 rounded-card border border-dashed border-hairline-strong text-sm font-medium text-fg-muted transition-colors duration-200 hover:border-fg hover:text-fg"
      >
        <Plus size={16} strokeWidth={2} aria-hidden />
        Add Pokémon
      </button>
    );
  }

  const name = species?.displayName ?? humanizeSlug(slot.speciesName ?? "");
  const primary = types[0];

  return (
    <button
      type="button"
      onClick={() => onEdit(index)}
      aria-label={`Edit ${name}`}
      className="group flex min-h-[148px] flex-col gap-2.5 rounded-card border border-hairline bg-panel p-3.5 text-left transition-colors duration-200 hover:border-fg"
    >
      <div className="flex items-center gap-3">
        <span
          className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl"
          style={{
            background: primary ? `color-mix(in srgb, ${typeColorVar(primary)} 14%, white)` : "var(--surface-sunk)",
          }}
        >
          {species?.spriteUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={species.spriteUrl} alt="" width={48} height={48} loading="lazy" className="size-full object-contain" />
          ) : null}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-body font-semibold tracking-snug text-fg">
              {details.isMega ? `Mega ${name}` : name}
            </span>
            {types.map((t) => (
              <TypeIcon key={t} type={t} size={16} title={`${t} type`} />
            ))}
          </div>
          <p className="truncate text-caption text-fg-muted">
            {[details.abilityName ?? "No ability", details.itemName ?? "No item"].join(" · ")}
          </p>
        </div>
      </div>

      {view === "moves" ? <MovesFace moves={slot.moves} /> : <StatsFace index={index} />}
    </button>
  );
}

function MovesFace({ moves }: { moves: readonly (string | null)[] }) {
  const queries = useMoves(moves);
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
      {moves.map((move, i) => {
        const type = queries[i]?.data?.type;
        return (
          <li key={i} className="flex min-w-0 items-center gap-1.5 text-sm">
            {move && type ? (
              <TypeIcon type={type} size={16} />
            ) : (
              <span className="size-4 shrink-0 rounded-full bg-void" aria-hidden />
            )}
            <span className={`truncate ${move ? "text-fg" : "text-fg-muted"}`}>
              {move ? humanizeSlug(move) : "No move"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function StatsFace({ index }: { index: number }) {
  const { slot, gameMode, baseStats } = useSlotDetails(index);
  if (!baseStats) return <p className="text-caption text-fg-muted">Loading stats…</p>;
  const system = statSystemFor(gameMode);
  const finals = system.compute(baseStats, slot.evs, slot.nature, slot.level);

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
      {STAT_LAYOUT.map(({ key, label }) => {
        const mult = key === "hp" ? 1 : natureMultiplierFor(slot.nature, key);
        const points = slot.evs[key];
        return (
          <div key={key} className="flex items-center gap-2 text-caption">
            <dt className="w-[4.25rem] shrink-0 text-fg-dim">
              {label}
              {mult > 1 ? <span className="ml-0.5 text-alert" title="Raised by nature">↑</span> : null}
              {mult < 1 ? <span className="ml-0.5 text-info" title="Lowered by nature">↓</span> : null}
            </dt>
            <dd className="mono w-8 shrink-0 text-right font-medium text-fg">{finals[key]}</dd>
            <dd className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-void" aria-hidden>
              <span
                className="block h-full rounded-full bg-fill"
                style={{ width: `${(points / system.perStatMax) * 100}%` }}
              />
            </dd>
            <dd className="mono w-7 shrink-0 text-right text-fg-muted" title={`${points} ${system.unit}`}>
              {points}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
