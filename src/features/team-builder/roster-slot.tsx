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
import { typeColorVar } from "@/components/ui/type-icon";
import { MoveSummary } from "./move-summary";
import { PresetSelector } from "@/features/ev-presets/preset-selector";
import { isCompatible } from "@/lib/game-mode/mega-evolution-map";
import { getMegaForm } from "@/lib/game-mode/mega-forms";
import type { PokemonType } from "@/types/pokemon";

interface RosterSlotProps {
  index: number;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-hairline px-5 pt-4 pb-5">
      <h3 className="mb-3 text-caption font-semibold text-fg">{title}</h3>
      {children}
    </section>
  );
}

function prettyName(slug: string): string {
  return slug
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join(" ");
}

export function RosterSlot({ index }: RosterSlotProps) {
  const slot = useRosterSlot(index);
  const setSpecies = useTeamStore((state) => state.setSpecies);
  const setAbility = useTeamStore((state) => state.setAbility);
  const setItem = useTeamStore((state) => state.setItem);
  const setTeraType = useTeamStore((state) => state.setTeraType);
  const setMegaEvolved = useTeamStore((state) => state.setMegaEvolved);
  const setMove = useTeamStore((state) => state.setMove);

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

  const isMega = Boolean(slot.megaEvolved && megaForm);
  const effectiveTypes = isMega && megaForm
    ? megaForm.types.filter((t): t is PokemonType => t !== undefined)
    : species?.types ?? [];

  const primaryType = effectiveTypes[0];
  const spriteBackdrop = primaryType
    ? `color-mix(in srgb, ${typeColorVar(primaryType)} 14%, white)`
    : "var(--surface-sunk)";

  return (
    <article className="panel" aria-label={`Team slot ${index + 1}`}>
      {/* Identity: the name is the title, and also the search field. */}
      <div className="flex items-start gap-4 p-5">
        <div
          className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl"
          style={{ background: spriteBackdrop }}
        >
          {species?.spriteUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={species.spriteUrl}
              alt=""
              width={80}
              height={80}
              loading="lazy"
              className="size-full object-contain"
            />
          ) : (
            <span className="mono text-caption text-fg-muted">{index + 1}</span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-0.5">
          <PokemonPicker
            value={
              slot.speciesId !== null && slot.speciesName !== null
                ? { id: slot.speciesId, name: slot.speciesName }
                : null
            }
            onSelect={(payload) => setSpecies(index, payload)}
          />
          {species ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {effectiveTypes.map((type) => (
                <TypeBadge key={type} type={type} size="sm" />
              ))}
              {isMega ? (
                <span className="ml-1 text-caption font-medium text-accent">Mega form</span>
              ) : null}
              <span className="mono ml-auto text-caption text-fg-muted">#{species.id}</span>
            </div>
          ) : speciesQuery.isLoading && slot.speciesId !== null ? (
            <p className="text-caption text-fg-muted">Loading…</p>
          ) : speciesQuery.isError ? (
            <p className="text-caption text-alert">Couldn&apos;t load this Pokémon. Check your connection and pick it again.</p>
          ) : (
            <p className="text-caption text-fg-muted">Slot {index + 1} is empty</p>
          )}
        </div>
      </div>

      {species ? (
        <>
          <Section title="Build">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                <div className="flex flex-col gap-1.5">
                  <span className="label">Mega Evolution</span>
                  <button
                    type="button"
                    onClick={() => setMegaEvolved(index, !slot.megaEvolved)}
                    aria-pressed={slot.megaEvolved ?? false}
                    className={`btn justify-start rounded-xl py-2 ${slot.megaEvolved ? "btn-primary" : ""}`}
                  >
                    {slot.megaEvolved ? "Mega evolved" : "Use base form"}
                  </button>
                  {megaForm ? (
                    <span className="text-caption text-fg-muted">
                      Ability becomes {prettyName(megaForm.ability)}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </Section>

          <Section title="Moves">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
          </Section>

          <Section title="Coverage and EVs">
            <div className="flex flex-col gap-5">
              <MoveSummary moves={slot.moves} ability={slot.ability} />
              <PresetSelector
                slotIndex={index}
                baseStats={isMega && megaForm ? megaForm.baseStats : species.baseStats}
              />
            </div>
          </Section>
        </>
      ) : null}
    </article>
  );
}
