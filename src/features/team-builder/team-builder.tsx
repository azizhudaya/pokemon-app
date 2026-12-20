"use client";

import { useMemo, useState } from "react";
import { useTeamStore, TEAM_SIZE } from "@/store/team-store";
import { useUiStore } from "@/store/ui-store";
import { useGameMode } from "@/store/game-mode-context";
import { useRegulationData } from "@/lib/regulation/use-regulation-data";
import { isMegaStone } from "@/lib/regulation";
import { DuplicateItemWarning } from "./duplicate-item-warning";
import { useReconcileRoster } from "./use-reconcile-roster";
import { TeamCard } from "./team-card";
import { TeamWarning } from "./team-warning";
import { TeamActionsMenu, type TeamAction } from "./team-actions-menu";
import { useSlotDetails } from "./use-slot-details";
import { openEditor } from "./edit-screen";
import { PokemonPickerDialog, type PickedPokemon } from "./pokemon-picker";
import { TemplatesModal } from "@/features/templates/templates-modal";
import { ShowdownModal } from "@/features/showdown-io/showdown-modal";
import { ShareModal } from "@/features/share/share-modal";
import { Segmented } from "@/components/ui/segmented";

/** Hidden for now; flip to bring back the "only one can Mega Evolve" warning. */
const SHOW_MEGA_STONE_WARNING = false;

/**
 * The six team cards, flipped between moves and stats. A card opens its
 * Pokémon's editor (a page of its own, see EditScreen); choosing which
 * Pokémon fills a slot happens here, from the card.
 */
export function TeamBuilder() {
  const roster = useTeamStore((state) => state.roster);
  const clearTeam = useTeamStore((state) => state.clearTeam);
  const analyticsHidden = useUiStore((state) => state.analyticsHidden);
  const rosterView = useUiStore((state) => state.rosterView);
  const setRosterView = useUiStore((state) => state.setRosterView);
  const gameMode = useGameMode();

  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [showdownOpen, setShowdownOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  /** Slot whose Pokémon is being chosen. */
  const [choosing, setChoosing] = useState<number | null>(null);

  const filledCount = useMemo(
    () => roster.filter((slot) => slot.speciesId !== null).length,
    [roster],
  );
  const { dex } = useRegulationData();
  useReconcileRoster();
  const stoneHolders =
    gameMode === "champions" && dex
      ? roster.filter((slot) => slot.speciesId !== null && isMegaStone(dex, slot.item)).length
      : 0;

  const confirmClear = () => {
    if (confirm("Remove every Pokémon from this team?")) clearTeam();
  };

  // On phones the main button is Share (or the template picker while empty); the rest go in ⋯.
  const menuActions: TeamAction[] = [
    ...(filledCount > 0 ? [{ label: "Start from a template", onSelect: () => setTemplatesOpen(true) }] : []),
    { label: "Import or export", onSelect: () => setShowdownOpen(true) },
    ...(filledCount > 0 ? [{ label: "Clear team", onSelect: confirmClear, danger: true }] : []),
  ];

  const gridClass = analyticsHidden
    ? "grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3"
    : "grid grid-cols-1 gap-2.5 md:grid-cols-2";

  return (
    <section aria-label="Team builder" className="flex flex-col gap-2.5">
      {/* The team's actions sit next to the card tabs, below. */}
      <header>
        <h1 className="text-title font-semibold leading-tight tracking-title text-fg">Your team</h1>
      </header>

      {SHOW_MEGA_STONE_WARNING && stoneHolders > 1 ? (
        <TeamWarning>
          Only one can Mega Evolve per battle. <span className="mono">{stoneHolders}</span> Pokémon on this
          team hold a Mega Stone.
        </TeamWarning>
      ) : null}

      {gameMode === "champions" ? <DuplicateItemWarning roster={roster} /> : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented role="tablist" aria-label="Card details">
          <button type="button" role="tab" aria-selected={rosterView === "moves"} onClick={() => setRosterView("moves")}>
            Moves &amp; more
          </button>
          <button type="button" role="tab" aria-selected={rosterView === "stats"} onClick={() => setRosterView("stats")}>
            Stats
          </button>
        </Segmented>
        {/* Wider screens: every action, spelled out. */}
        <div className="ml-auto hidden flex-wrap items-center gap-2 sm:flex">
          <button type="button" onClick={() => setTemplatesOpen(true)} className="btn">
            Start from a template
          </button>
          <button type="button" onClick={() => setShowdownOpen(true)} className="btn">
            Import or export
          </button>
          {filledCount > 0 ? (
            <button type="button" onClick={confirmClear} className="btn btn-danger">
              Clear team
            </button>
          ) : null}
          {filledCount > 0 ? (
            <button type="button" onClick={() => setShareOpen(true)} className="btn btn-primary">
              Share team
            </button>
          ) : null}
        </div>
        {/* Phones: one main action, the rest behind ⋯. */}
        <div className="ml-auto flex items-center gap-2 sm:hidden">
          {filledCount > 0 ? (
            <button type="button" onClick={() => setShareOpen(true)} className="btn btn-primary">
              Share team
            </button>
          ) : (
            <button type="button" onClick={() => setTemplatesOpen(true)} className="btn">
              Start from a template
            </button>
          )}
          <TeamActionsMenu actions={menuActions} />
        </div>
        <p className="w-full text-caption text-fg-muted">
          <span className="mono">{filledCount}</span> of <span className="mono">{TEAM_SIZE}</span> Pokémon
          {" for "}
          {gameMode === "champions" ? "Pokémon Champions" : "Scarlet & Violet"}
        </p>
      </div>
      <div className={gridClass}>
        {Array.from({ length: TEAM_SIZE }).map((_, i) => (
          <TeamCard key={i} index={i} view={rosterView} onEdit={openEditor} onChoose={setChoosing} />
        ))}
      </div>

      {choosing !== null ? <SlotPicker index={choosing} onDone={() => setChoosing(null)} /> : null}
      <TemplatesModal open={templatesOpen} onClose={() => setTemplatesOpen(false)} />
      <ShowdownModal open={showdownOpen} onClose={() => setShowdownOpen(false)} />
      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} />
    </section>
  );
}

/** Fills or replaces one slot's Pokémon, then opens its editor. */
function SlotPicker({ index, onDone }: { index: number; onDone: () => void }) {
  const { slot, displayName, megaForm } = useSlotDetails(index);
  const setSpecies = useTeamStore((state) => state.setSpecies);
  const setSpeciesAsMega = useTeamStore((state) => state.setSpeciesAsMega);

  const current: PickedPokemon | null =
    slot.speciesId !== null && slot.speciesName !== null
      ? { id: slot.speciesId, name: slot.speciesName, megaStone: megaForm?.megaStoneId }
      : null;

  const pick = (picked: PickedPokemon) => {
    // The same Pokémon again keeps its build.
    const same = current !== null && current.id === picked.id && current.megaStone === picked.megaStone;
    if (!same) {
      if (picked.megaStone) setSpeciesAsMega(index, picked, picked.megaStone);
      else setSpecies(index, picked);
    }
    onDone();
    openEditor(index);
  };

  return (
    <PokemonPickerDialog
      title={current ? `Replace ${displayName}` : "Add a Pokémon"}
      current={current}
      onPick={pick}
      onClose={onDone}
    />
  );
}
