"use client";

import { Plus } from "lucide-react";
import { useMoves } from "@/features/pokemon-data/hooks";
import { TypeIcon, typeColorVar } from "@/components/ui/type-icon";
import { textOnType, typeHex } from "@/components/ui/type-color";
import { humanizeSlug } from "@/lib/pokeapi/display";
import { natureMultiplierFor } from "@/lib/stat-calc";
import { statSystemFor } from "@/lib/stat-system";
import type { RosterView } from "@/store/ui-store";
import type { PokemonType, StatKey } from "@/types/pokemon";
import { useDefaultAbility, useSlotDetails } from "./use-slot-details";
import { CARD_MOTION, CROSSFADE, GROUP_HOVER_ZOOM } from "@/components/ui/motion";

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

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function TeamCard({ index, view, onEdit }: TeamCardProps) {
  const details = useSlotDetails(index);
  useDefaultAbility(index);
  const { slot, species, types, displayName } = details;

  if (slot.speciesId === null) {
    return (
      <button
        type="button"
        onClick={() => onEdit(index)}
        className={`flex min-h-[164px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-3xl border border-dashed border-hairline-strong text-sm font-medium text-fg-muted hover:text-fg ${CARD_MOTION}`}
      >
        <Plus size={16} strokeWidth={2} aria-hidden />
        Add Pokémon
      </button>
    );
  }

  const primary = types[0];
  const tint = (amount: number) =>
    primary ? `color-mix(in srgb, ${typeColorVar(primary)} ${amount}%, white)` : "var(--surface-sunk)";

  return (
    <article
      aria-label={displayName}
      className={`group @container relative flex min-h-[164px] flex-col gap-2 rounded-3xl border border-hairline bg-panel p-3 ${CARD_MOTION}`}
    >
      <header className="flex items-center gap-3">
        <span
          className={`flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border ${GROUP_HOVER_ZOOM}`}
          style={{ background: tint(10), borderColor: tint(30) }}
        >
          {species?.spriteUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={species.spriteUrl} alt="" width={56} height={56} loading="lazy" className="size-full object-contain" />
          ) : null}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="min-w-0 truncate font-display text-lg font-bold leading-6 tracking-snug text-fg">
              {displayName}
            </h2>
            <span className="flex shrink-0 gap-1">
              {types.map((t) => (
                <TypePill key={t} type={t} />
              ))}
            </span>
          </div>
          <dl className="flex min-w-0 gap-4 text-caption">
            <div className="flex min-w-0 gap-1.5">
              <dt className="text-fg-muted">Ability</dt>
              <dd className="truncate font-semibold text-fg">{details.abilityName ?? "None"}</dd>
            </div>
            <div className="flex min-w-0 gap-1.5">
              <dt className="text-fg-muted">Item</dt>
              <dd className="truncate font-semibold text-fg">{details.itemName ?? "None"}</dd>
            </div>
          </dl>
        </div>
      </header>

      <div className="h-px bg-hairline" aria-hidden />

      {/* Crossfade when the Moves / Stats tab changes. */}
      <div key={view} className={CROSSFADE}>
        {view === "moves" ? <MovesFace moves={slot.moves} /> : <StatsFace index={index} />}
      </div>

      {/* Covers the card, so the whole surface opens the editor. */}
      <button
        type="button"
        onClick={() => onEdit(index)}
        aria-label={`Edit ${displayName}`}
        className="absolute inset-0 cursor-pointer touch-manipulation rounded-3xl"
      />
    </article>
  );
}

function TypePill({ type }: { type: PokemonType }) {
  const color = typeHex(type);
  const ink = textOnType(type);
  return (
    <span
      title={cap(type)}
      className="inline-flex h-5 min-w-5 items-center justify-center gap-1 rounded-full px-1 text-[11px] font-semibold @min-[24rem]:pl-1.5 @min-[24rem]:pr-2"
      style={{ background: color, color: ink }}
    >
      <TypeIcon type={type} size={11} glyphOn={color} glyphColor={ink} />
      {/* Icon only on narrow cards, so the name keeps its room. */}
      <span className="sr-only @min-[24rem]:not-sr-only">{cap(type)}</span>
    </span>
  );
}

function MovesFace({ moves }: { moves: readonly (string | null)[] }) {
  const queries = useMoves(moves);
  return (
    <ul aria-label="Moves" className="grid grid-cols-2 gap-1.5">
      {moves.map((move, i) => {
        const type = move ? queries[i]?.data?.type : undefined;
        return (
          <li
            key={i}
            className={`flex h-8 min-w-0 items-center gap-2 rounded-xl border-[1.5px] px-1.5 ${
              type ? "" : "border-dashed border-hairline"
            }`}
            style={type ? { borderColor: typeColorVar(type) } : undefined}
          >
            {type ? (
              <TypeIcon type={type} size={20} title={`${type} type`} />
            ) : (
              <span className="size-5 shrink-0 rounded-full bg-void" aria-hidden />
            )}
            <span className={`truncate text-[13px] @min-[24rem]:text-sm ${move ? "font-semibold text-fg" : "text-fg-muted"}`}>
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
    <dl aria-label={`Stats, with ${system.unit}`} className="grid grid-cols-2 gap-x-4 gap-y-0.5">
      {STAT_LAYOUT.map(({ key, label }) => {
        const mult = key === "hp" ? 1 : natureMultiplierFor(slot.nature, key);
        const points = slot.evs[key];
        return (
          <div key={key} className="flex h-[22px] items-center gap-2 text-caption">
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
            <dd className="mono w-7 shrink-0 text-right text-fg-muted">{points}</dd>
          </div>
        );
      })}
    </dl>
  );
}
