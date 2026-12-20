"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useTeamStore, TEAM_SIZE } from "@/store/team-store";
import { useUiStore } from "@/store/ui-store";
import { useGameMode } from "@/store/game-mode-context";
import { typeTint } from "@/components/ui/type-icon";
import { Sprite } from "@/components/ui/sprite";
import { useRegulationData } from "@/lib/regulation/use-regulation-data";
import { isMegaStone } from "@/lib/regulation";
import { DuplicateItemWarning } from "./duplicate-item-warning";
import { useReconcileRoster } from "./use-reconcile-roster";
import { RosterSlot } from "./roster-slot";
import { TeamCard } from "./team-card";
import { TeamWarning } from "./team-warning";
import { TeamActionsMenu, type TeamAction } from "./team-actions-menu";
import { useSlotDetails } from "./use-slot-details";
import { TemplatesModal } from "@/features/templates/templates-modal";
import { ShowdownModal } from "@/features/showdown-io/showdown-modal";
import { ShareModal } from "@/features/share/share-modal";
import { Segmented } from "@/components/ui/segmented";

/** Hidden for now; flip to bring back the "only one can Mega Evolve" warning. */
const SHOW_MEGA_STONE_WARNING = false;

/**
 * Two modes on one page so the analysis column always stays in view:
 * - Team: six compact cards, flipped between moves and stats.
 * - Edit: one Pokémon's full editor, with a strip to jump between slots.
 */
export function TeamBuilder() {
  const roster = useTeamStore((state) => state.roster);
  const clearTeam = useTeamStore((state) => state.clearTeam);
  const analyticsHidden = useUiStore((state) => state.analyticsHidden);
  const rosterView = useUiStore((state) => state.rosterView);
  const setRosterView = useUiStore((state) => state.setRosterView);
  const editingSlot = useUiStore((state) => state.editingSlot);
  const setEditingSlot = useUiStore((state) => state.setEditingSlot);
  const gameMode = useGameMode();

  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [showdownOpen, setShowdownOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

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

  // Esc closes the editor, unless a dialog or an open list owns the key.
  useEffect(() => {
    if (editingSlot === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector('[role="dialog"], [role="listbox"]')) return;
      setEditingSlot(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editingSlot, setEditingSlot]);

  const confirmClear = () => {
    if (confirm("Remove every Pokémon from this team?")) {
      clearTeam();
      setEditingSlot(null);
    }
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

      {editingSlot === null ? (
        <>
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
              <TeamCard key={i} index={i} view={rosterView} onEdit={setEditingSlot} />
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={() => setEditingSlot(null)} className="btn">
              <ArrowLeft size={14} strokeWidth={2} aria-hidden />
              Whole team
            </button>
            <nav aria-label="Edit another Pokémon" className="flex gap-1.5">
              {Array.from({ length: TEAM_SIZE }).map((_, i) => (
                <SlotTab key={i} index={i} current={i === editingSlot} onPick={setEditingSlot} />
              ))}
            </nav>
            <button type="button" onClick={() => setEditingSlot(null)} className="btn btn-primary">
              Done
            </button>
          </div>
          <RosterSlot key={editingSlot} index={editingSlot} />
        </div>
      )}

      <TemplatesModal open={templatesOpen} onClose={() => setTemplatesOpen(false)} />
      <ShowdownModal open={showdownOpen} onClose={() => setShowdownOpen(false)} />
      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} />
    </section>
  );
}

function SlotTab({ index, current, onPick }: { index: number; current: boolean; onPick: (i: number) => void }) {
  const { displayName, types, spriteUrl } = useSlotDetails(index);
  const label = displayName || `Empty slot ${index + 1}`;
  return (
    <button
      type="button"
      onClick={() => onPick(index)}
      aria-current={current ? "true" : undefined}
      aria-label={`Edit ${label}`}
      title={label}
      className={`flex size-11 items-center justify-center overflow-hidden rounded-xl border-2 transition-colors ${
        current ? "border-fg" : "border-transparent hover:border-hairline-strong"
      }`}
      style={{ background: typeTint(types[0], 14) }}
    >
      <Sprite
        src={spriteUrl}
        size={44}
        fallback={<span className="mono text-caption text-fg-muted">{index + 1}</span>}
      />
    </button>
  );
}
