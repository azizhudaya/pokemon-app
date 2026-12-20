"use client";

import { useCallback, useMemo, useState } from "react";
import { pickedMoves, useTeamStore } from "@/store/team-store";
import { PokemonPicker, type PickedPokemon } from "./pokemon-picker";
import { AbilitySelect } from "./ability-select";
import { ItemSelect } from "./item-select";
import { TeraTypeSelect } from "./tera-type-select";
import { MoveSelect } from "./move-select";
import { MovePicker } from "./move-picker/move-picker";
import { MegaEvolvePrompt } from "./mega-evolve-prompt";
import { useDefaultAbility, useSlotDetails, type SlotDetails } from "./use-slot-details";
import { SlotIssuesNotice } from "./legality";
import { SavedBuild } from "./saved-build";
import { TypeBadge } from "@/components/ui/type-badge";
import { typeTint } from "@/components/ui/type-icon";
import { Sprite } from "@/components/ui/sprite";
import { MoveSummary } from "./move-summary";
import { StatEditor } from "@/features/ev-presets/stat-editor";
import { getMegaForm } from "@/lib/game-mode/mega-forms";
import { getLegalMoves, getRemovedMoves } from "@/lib/regulation";
import { useRegulationData } from "@/lib/regulation/use-regulation-data";
import type { PokemonSpecies } from "@/types/pokemon";

interface RosterSlotProps {
  index: number;
}

/** Omit `title` when the content labels itself. */
function Section({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-hairline px-5 pt-4 pb-5">
      {title ? <h3 className="mb-3 text-caption font-semibold text-fg">{title}</h3> : null}
      {children}
    </section>
  );
}

export function RosterSlot({ index }: RosterSlotProps) {
  const details = useSlotDetails(index);
  const { slot, gameMode, species, speciesQuery, megaForm, types, baseStats, spriteUrl, issues } =
    details;
  useDefaultAbility(index);
  const setSpecies = useTeamStore((state) => state.setSpecies);
  const setSpeciesAsMega = useTeamStore((state) => state.setSpeciesAsMega);
  const setAbility = useTeamStore((state) => state.setAbility);
  const setItem = useTeamStore((state) => state.setItem);
  const setTeraType = useTeamStore((state) => state.setTeraType);
  const megaEvolve = useTeamStore((state) => state.megaEvolve);
  const revertMega = useTeamStore((state) => state.revertMega);

  // Only Champions has Mega Evolution; the stone must match this species.
  const canEvolve =
    gameMode === "champions" &&
    !slot.megaEvolved &&
    slot.item !== null &&
    slot.speciesId !== null &&
    getMegaForm(slot.speciesId, slot.item) !== undefined;

  // A stone just chosen for this species, awaiting the Mega Evolve question.
  const [offeredStone, setOfferedStone] = useState<string | null>(null);
  const offeredMega =
    offeredStone && offeredStone === slot.item && !slot.megaEvolved && slot.speciesId !== null
      ? getMegaForm(slot.speciesId, offeredStone)
      : undefined;
  const closePrompt = useCallback(() => setOfferedStone(null), []);

  const pickPokemon = (picked: PickedPokemon | null) => {
    if (picked?.megaStone) setSpeciesAsMega(index, picked, picked.megaStone);
    else setSpecies(index, picked);
  };

  const pickItem = (item: string | null) => {
    setItem(index, item);
    setOfferedStone(gameMode === "champions" ? item : null);
  };

  return (
    <article className="panel" aria-label={`Team slot ${index + 1}`}>
      {/* Identity: the name is the title, and also the search field. */}
      <div className="flex items-start gap-3 p-5 sm:gap-4">
        <div
          className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl sm:size-20"
          style={{ background: typeTint(types[0], 14) }}
        >
          <Sprite
            src={spriteUrl}
            size={80}
            fallback={<span className="mono text-caption text-fg-muted">{index + 1}</span>}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-0.5">
          <PokemonPicker
            value={
              slot.speciesId !== null && slot.speciesName !== null
                ? {
                    id: slot.speciesId,
                    name: slot.speciesName,
                    megaStone: megaForm?.megaStoneId,
                  }
                : null
            }
            onSelect={pickPokemon}
          />
          {species ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {types.map((type) => (
                <TypeBadge key={type} type={type} size="sm" />
              ))}
              {megaForm ? (
                <span className="ml-1 text-caption font-medium text-accent">Mega form</span>
              ) : null}
              <span className="mono ml-auto text-caption text-fg-muted">
                #{species.dexNo ?? species.id}
              </span>
            </div>
          ) : speciesQuery.isLoading && slot.speciesId !== null ? (
            <p className="text-caption text-fg-muted">Loading…</p>
          ) : speciesQuery.isError ? (
            <p className="text-caption text-alert">Couldn&apos;t load this Pokémon. Check your connection and pick it again.</p>
          ) : slot.speciesId === null ? (
            <p className="text-caption text-fg-muted">Slot {index + 1} is empty</p>
          ) : null}
        </div>
      </div>

      <SlotIssuesNotice details={details} />
      {issues.species ? (
        <Section title="Saved build">
          <SavedBuild details={details} />
        </Section>
      ) : null}

      {species ? (
        <>
          <Section title="Build">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AbilitySelect
                value={slot.ability}
                abilities={species.abilities}
                megaAbility={megaForm ? { slug: megaForm.ability, name: megaForm.abilityName } : undefined}
                onChange={(next) => setAbility(index, next)}
              />
              <ItemSelect
                value={slot.item}
                speciesId={slot.speciesId}
                onChange={pickItem}
                onRevert={megaForm ? () => revertMega(index) : undefined}
                // Hidden while the prompt asks the same thing.
                onEvolve={canEvolve && !offeredMega ? () => megaEvolve(index) : undefined}
              />
              <TeraTypeSelect
                value={slot.teraType}
                onChange={(next) => setTeraType(index, next)}
              />
            </div>
          </Section>

          <Section title={gameMode === "champions" ? undefined : "Moves"}>
            {gameMode === "champions" ? (
              <ChampionsMoves index={index} details={details} />
            ) : (
              <SvMoves index={index} species={species} moves={slot.moves} />
            )}
            <div className="mt-4">
              <MoveSummary moves={slot.moves} ability={megaForm?.ability ?? slot.ability} />
            </div>
          </Section>

          <Section title="Stats">
            <StatEditor slotIndex={index} baseStats={baseStats ?? species.baseStats} />
          </Section>
        </>
      ) : null}

      {offeredMega && species ? (
        <MegaEvolvePrompt
          baseName={species.displayName}
          megaName={offeredMega.name}
          onConfirm={() => {
            megaEvolve(index);
            closePrompt();
          }}
          onCancel={closePrompt}
        />
      ) : null}
    </article>
  );
}

function ChampionsMoves({ index, details }: { index: number; details: SlotDetails }) {
  const { slot, issues, regulationLabel } = details;
  const dex = useRegulationData().dex;
  const setMoves = useTeamStore((state) => state.setMoves);
  const legal = useMemo(() => (dex ? getLegalMoves(dex, slot.speciesId) : []), [dex, slot.speciesId]);
  const removed = useMemo(
    () => (dex ? getRemovedMoves(dex, slot.speciesId) : []),
    [dex, slot.speciesId],
  );
  if (!dex || !regulationLabel) return null;

  return (
    <MovePicker
      moves={legal}
      removed={removed}
      value={pickedMoves(slot)}
      illegal={issues.moves}
      regulation={regulationLabel}
      moveInfo={(slug) => dex.moves.get(slug)}
      onChange={(moves) => setMoves(index, moves)}
    />
  );
}

/** Scarlet & Violet keeps one field per move slot. */
function SvMoves({
  index,
  species,
  moves,
}: {
  index: number;
  species: PokemonSpecies;
  moves: readonly (string | null)[];
}) {
  const setMove = useTeamStore((state) => state.setMove);
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {moves.map((move, moveIndex) => (
        <MoveSelect
          key={moveIndex}
          slotIndex={moveIndex}
          value={move}
          legalMoves={species.moves}
          selectedOtherMoves={moves.filter((_, i) => i !== moveIndex)}
          onChange={(next) => setMove(index, moveIndex, next)}
        />
      ))}
    </div>
  );
}
