"use client";

import { useTeamStore, useRosterSlot } from "@/store/team-store";
import { useGameMode } from "@/store/game-mode-context";
import { useSpecies } from "@/features/pokemon-data/hooks";
import { PokemonPicker } from "./pokemon-picker";
import { AbilitySelect } from "./ability-select";
import { ItemSelect } from "./item-select";
import { TeraTypeSelect } from "./tera-type-select";
import { MoveSelect } from "./move-select";
import { TypeBadge } from "@/components/ui/type-badge";
import { MoveSummary } from "./move-summary";
import { PresetSelector } from "@/features/ev-presets/preset-selector";
import { isCompatible } from "@/lib/game-mode/mega-evolution-map";
import { getMegaForm } from "@/lib/game-mode/mega-forms";
import type { PokemonType } from "@/types/pokemon";

interface RosterSlotProps {
  index: number;
}

export function RosterSlot({ index }: RosterSlotProps) {
  const slot = useRosterSlot(index);
  const setSpecies = useTeamStore((state) => state.setSpecies);
  const setAbility = useTeamStore((state) => state.setAbility);
  const setItem = useTeamStore((state) => state.setItem);
  const setTeraType = useTeamStore((state) => state.setTeraType);
  const setMegaEvolved = useTeamStore((state) => state.setMegaEvolved);
  const setMove = useTeamStore((state) => state.setMove);
  const clearSlot = useTeamStore((state) => state.clearSlot);

  const gameMode = useGameMode();
  const speciesQuery = useSpecies(slot.speciesId);
  const species = speciesQuery.data;

  const canMegaEvolve =
    gameMode === "champions" &&
    slot.speciesId !== null &&
    slot.item !== null &&
    isCompatible(slot.item, slot.speciesId);

  const megaForm =
    canMegaEvolve && slot.item && slot.speciesId !== null
      ? getMegaForm(slot.speciesId, slot.item)
      : undefined;

  const effectiveTypes = slot.megaEvolved && megaForm
    ? megaForm.types.filter((t): t is PokemonType => t !== undefined)
    : species?.types ?? [];

  return (
    <article className="panel" aria-label={`Team slot ${index + 1}`}>
      <header className="panel-header">
        <span className="label-strong">
          SLOT {String(index + 1).padStart(2, "0")}
          {slot.megaEvolved && megaForm ? (
            <span className="text-accent"> · MEGA</span>
          ) : null}
        </span>
        <div className="flex items-center gap-3">
          {species ? (
            <span className="label mono text-fg-muted">
              #{String(species.id).padStart(4, "0")}
            </span>
          ) : null}
          {slot.speciesId !== null ? (
            <button
              type="button"
              onClick={() => clearSlot(index)}
              className="label text-fg-muted hover:text-alert transition-colors"
              aria-label={`Clear slot ${index + 1}`}
            >
              ×
            </button>
          ) : null}
        </div>
      </header>

      <div className="flex flex-col">
        {/* ── Pokemon identity ─────────────────────────────────────── */}
        <div className="p-4 flex gap-4 items-start">
          <div className="w-20 h-20 shrink-0 bg-void border border-hairline flex items-center justify-center overflow-hidden">
            {species?.spriteUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={species.spriteUrl}
                alt={`${species.displayName} sprite`}
                width={80}
                height={80}
                loading="lazy"
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="label text-fg-muted">EMPTY</span>
            )}
          </div>
          <div className="flex-1 min-w-0 flex flex-col gap-2">
            <PokemonPicker
              value={
                slot.speciesId !== null && slot.speciesName !== null
                  ? { id: slot.speciesId, name: slot.speciesName }
                  : null
              }
              onSelect={(payload) => setSpecies(index, payload)}
            />
            {species ? (
              <div className="flex items-center gap-3 flex-wrap">
                <span className="mono text-sm tracking-wider text-fg">
                  {slot.megaEvolved && megaForm
                    ? `MEGA ${species.displayName.toUpperCase()}`
                    : species.displayName.toUpperCase()}
                </span>
                <div className="flex items-center gap-1">
                  {effectiveTypes.map((type) => (
                    <TypeBadge key={type} type={type} size="xs" />
                  ))}
                </div>
              </div>
            ) : (
              <div className="label text-fg-muted">NO SELECTION</div>
            )}
          </div>
        </div>

        {speciesQuery.isLoading && slot.speciesId !== null ? (
          <div className="px-4 pb-4 label text-fg-muted">LOADING SPECIES DATA...</div>
        ) : null}
        {speciesQuery.isError ? (
          <div className="px-4 pb-4 label text-alert">ERROR LOADING SPECIES</div>
        ) : null}

        {species ? (
          <>
            {/* ── Config section ───────────────────────────────────── */}
            <div className="border-t border-hairline px-4 py-2 flex items-center gap-2 bg-void/20">
              <span className="label text-fg-muted">CONFIG</span>
            </div>
            <div className="p-4 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AbilitySelect
                value={slot.ability}
                abilities={species.abilities}
                onChange={(next) => setAbility(index, next)}
              />
              <ItemSelect
                value={slot.item}
                speciesId={slot.speciesId}
                onChange={(next) => setItem(index, next)}
              />
              <TeraTypeSelect
                value={slot.teraType}
                onChange={(next) => setTeraType(index, next)}
              />
              {canMegaEvolve ? (
                <div className="flex flex-col gap-1">
                  <span className="label-strong">MEGA EVOLVE</span>
                  <button
                    type="button"
                    onClick={() => setMegaEvolved(index, !slot.megaEvolved)}
                    aria-pressed={slot.megaEvolved ?? false}
                    className={`label px-3 py-2 border transition-colors text-left ${
                      slot.megaEvolved
                        ? "border-accent/60 bg-accent/10 text-accent"
                        : "border-hairline text-fg-dim hover:text-fg hover:border-hairline-strong"
                    }`}
                  >
                    {slot.megaEvolved ? "◉ MEGA EVOLVED" : "○ BASE FORM"}
                  </button>
                  {megaForm ? (
                    <span className="label text-fg-muted">
                      {megaForm.ability.toUpperCase().replace(/-/g, " ")}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* ── Moveset section ──────────────────────────────────── */}
            <div className="border-t border-hairline px-4 py-2 flex items-center gap-2 bg-void/20">
              <span className="label text-fg-muted">MOVESET</span>
            </div>
            <div className="p-4 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {slot.moves.map((move, moveIndex) => (
                <MoveSelect
                  key={moveIndex}
                  slotIndex={moveIndex}
                  value={move}
                  legalMoves={species.moves}
                  selectedOtherMoves={slot.moves.filter((_, i) => i !== moveIndex)}
                  onChange={(next) => setMove(index, moveIndex, next)}
                />
              ))}
            </div>

            {/* ── Move summary + EV presets ────────────────────────── */}
            <div className="border-t border-hairline px-4 py-2 flex items-center gap-2 bg-void/20">
              <span className="label text-fg-muted">COVERAGE & EVS</span>
            </div>
            <div className="p-4 pt-3 flex flex-col gap-4">
              <MoveSummary moves={slot.moves} ability={slot.ability} />
              <PresetSelector
                slotIndex={index}
                baseStats={slot.megaEvolved && megaForm ? megaForm.baseStats : species.baseStats}
              />
            </div>
          </>
        ) : null}
      </div>
    </article>
  );
}
