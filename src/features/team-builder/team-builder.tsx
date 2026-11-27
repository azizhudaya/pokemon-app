"use client";

import { useMemo, useState } from "react";
import { useTeamStore, TEAM_SIZE } from "@/store/team-store";
import { useUiStore } from "@/store/ui-store";
import { useGameMode } from "@/store/game-mode-context";
import { RosterSlot } from "./roster-slot";
import { TemplatesModal } from "@/features/templates/templates-modal";
import { ShowdownModal } from "@/features/showdown-io/showdown-modal";
import { ShareModal } from "@/features/share/share-modal";

export function TeamBuilder() {
  const roster = useTeamStore((state) => state.roster);
  const clearTeam = useTeamStore((state) => state.clearTeam);
  const analyticsHidden = useUiStore((state) => state.analyticsHidden);
  const gameMode = useGameMode();

  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [showdownOpen, setShowdownOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const filledCount = useMemo(
    () => roster.filter((slot) => slot.speciesId !== null).length,
    [roster],
  );

  const megaEvolvedCount = useMemo(
    () => roster.filter((slot) => slot.megaEvolved).length,
    [roster],
  );

  const rosterGridClass = analyticsHidden
    ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
    : "grid grid-cols-1 xl:grid-cols-2 gap-4";

  return (
    <section aria-label="Team builder" className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-title font-semibold leading-tight tracking-title text-fg">Your team</h1>
          <p className="mt-1 text-body text-fg-muted">
            <span className="mono">{filledCount}</span> of <span className="mono">{TEAM_SIZE}</span> Pokémon
            {" for "}
            {gameMode === "champions" ? "Pokémon Champions" : "Scarlet & Violet"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setTemplatesOpen(true)} className="btn">
            Start from a template
          </button>
          <button type="button" onClick={() => setShowdownOpen(true)} className="btn">
            Import or export
          </button>
          {filledCount > 0 ? (
            <button
              type="button"
              onClick={() => {
                if (confirm("Remove every Pokémon from this team?")) clearTeam();
              }}
              className="btn btn-danger"
            >
              Clear team
            </button>
          ) : null}
          {filledCount > 0 ? (
            <button type="button" onClick={() => setShareOpen(true)} className="btn btn-primary">
              Share team
            </button>
          ) : null}
        </div>
      </header>

      {gameMode === "champions" && megaEvolvedCount > 1 ? (
        <div
          role="alert"
          className="rounded-2xl border border-warn/30 bg-warn/5 px-4 py-3 text-caption text-warn"
        >
          Only one Pokémon can Mega Evolve per battle. Turn it off on the others so the analysis matches what you can bring.
        </div>
      ) : null}

      <div className={rosterGridClass}>
        {Array.from({ length: TEAM_SIZE }).map((_, i) => (
          <RosterSlot key={i} index={i} />
        ))}
      </div>

      <TemplatesModal open={templatesOpen} onClose={() => setTemplatesOpen(false)} />
      <ShowdownModal open={showdownOpen} onClose={() => setShowdownOpen(false)} />
      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} />
    </section>
  );
}
