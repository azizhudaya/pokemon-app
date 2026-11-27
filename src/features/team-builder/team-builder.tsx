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
      <header className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="label-strong">TEAM BUILDER</h2>
          <p className="mono text-[12px] text-fg-muted tracking-widest uppercase mt-1">
            Roster // {String(filledCount).padStart(2, "0")}/{String(TEAM_SIZE).padStart(2, "0")}
            {gameMode === "champions" ? " · CHAMPIONS" : " · SCARLET/VIOLET"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="label text-fg-dim hover:text-accent transition-colors px-2 py-1 border border-hairline"
          >
            TEMPLATES
          </button>
          <button
            type="button"
            onClick={() => setShowdownOpen(true)}
            className="label text-fg-dim hover:text-accent transition-colors px-2 py-1 border border-hairline"
          >
            IMPORT / EXPORT
          </button>
          {filledCount > 0 ? (
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="label text-fg-dim hover:text-accent transition-colors px-2 py-1 border border-hairline"
            >
              SHARE
            </button>
          ) : null}
          {filledCount > 0 ? (
            <button
              type="button"
              onClick={() => {
                if (confirm("Clear the entire team?")) clearTeam();
              }}
              className="label text-fg-muted hover:text-alert transition-colors px-2 py-1 border border-hairline"
            >
              CLEAR TEAM
            </button>
          ) : null}
        </div>
      </header>

      {gameMode === "champions" && megaEvolvedCount > 1 ? (
        <div
          role="alert"
          className="border border-warn/50 bg-warn/10 px-3 py-2 mono text-[12px] text-warn"
        >
          ⚠ Only one Mega Evolution activates per battle — disable extras for accurate analytics.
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
