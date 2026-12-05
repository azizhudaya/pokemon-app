"use client";

import { useCallback, useEffect, useState } from "react";
import { getTemplatesForMode } from "@/data/templates";
import { REGULATIONS } from "@/data/champions/regulations";
import { useRegulationData } from "@/lib/regulation/use-regulation-data";
import { useGameMode } from "@/store/game-mode-context";
import { useTeamStore } from "@/store/team-store";
import type { TeamTemplate } from "@/types/team";
import { CloseButton } from "@/components/ui/close-button";

interface TemplatesModalProps {
  open: boolean;
  onClose: () => void;
}

export function TemplatesModal({ open, onClose }: TemplatesModalProps) {
  const gameMode = useGameMode();
  const loadTeam = useTeamStore((state) => state.loadTeam);
  const roster = useTeamStore((state) => state.roster);
  const [pendingTemplate, setPendingTemplate] = useState<TeamTemplate | null>(null);

  const regulationId = useRegulationData().dex?.info.id;
  // Teams from the chosen regulation first; older ones still make good starts.
  const templates = [...getTemplatesForMode(gameMode)].sort(
    (a, b) => Number(b.regulation === regulationId) - Number(a.regulation === regulationId),
  );
  const regulationLabel = (id?: string) => REGULATIONS.find((r) => r.id === id)?.label;
  const hasExistingRoster = roster.some((slot) => slot.speciesId !== null);

  const confirmAndLoad = useCallback(
    (template: TeamTemplate) => {
      loadTeam(template.slots);
      setPendingTemplate(null);
      onClose();
    },
    [loadTeam, onClose],
  );

  const handleChoose = useCallback(
    (template: TeamTemplate) => {
      if (hasExistingRoster) {
        setPendingTemplate(template);
      } else {
        confirmAndLoad(template);
      }
    },
    [hasExistingRoster, confirmAndLoad],
  );

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  const modeLabel = gameMode === "champions" ? "Pokémon Champions" : "Scarlet & Violet";
  const speciesList = (template: TeamTemplate) =>
    template.slots
      .map((s) => (s.speciesName ? s.speciesName.split("-").map((p) => p[0].toUpperCase() + p.slice(1)).join(" ") : ""))
      .filter(Boolean)
      .join(", ");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="templates-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-fg/25 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="panel flex max-h-[85vh] w-full max-w-3xl flex-col shadow-[0_24px_64px_rgba(0,0,0,0.18)] animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="panel-header shrink-0 pt-5">
          <div>
            <h2 id="templates-title" className="label-strong">Start from a template</h2>
            <p className="text-caption text-fg-muted">Proven teams for {modeLabel}. You can change anything afterwards.</p>
          </div>
          <CloseButton onClick={onClose} />
        </header>
        <div className="grid min-h-0 flex-1 grid-cols-1 content-start gap-3 overflow-y-auto px-5 pb-5 pt-2 sm:grid-cols-2">
          {templates.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => handleChoose(template)}
              className="flex flex-col gap-2 rounded-2xl border border-hairline bg-panel p-4 text-left transition-colors duration-200 hover:border-fg"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-body font-semibold tracking-snug text-fg">{template.name}</span>
                <span className="flex shrink-0 gap-1">
                  {template.regulation && template.regulation !== regulationId ? (
                    <span
                      title="Built for an older regulation set: some picks may not be legal in this one"
                      className="mono rounded-full border border-hairline-strong px-2 py-0.5 text-[11px] font-medium text-fg-dim"
                    >
                      {regulationLabel(template.regulation)}
                    </span>
                  ) : null}
                  {template.archetype ? (
                    <span className="rounded-full bg-void px-2 py-0.5 text-[11px] font-medium text-fg-dim">
                      {template.archetype}
                    </span>
                  ) : null}
                </span>
              </div>
              {template.description ? (
                <span className="text-sm leading-relaxed text-fg-dim">{template.description}</span>
              ) : null}
              {template.strategyNote ? (
                <span className="text-caption leading-relaxed text-fg-muted">{template.strategyNote}</span>
              ) : null}
              <span className="mt-auto pt-1 text-caption text-fg-muted">{speciesList(template)}</span>
            </button>
          ))}
        </div>
      </div>

      {pendingTemplate ? (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="overwrite-title"
          className="fixed inset-0 z-60 flex items-center justify-center bg-fg/25 p-4"
          onClick={() => setPendingTemplate(null)}
        >
          <div
            className="panel w-full max-w-md p-5 shadow-[0_24px_64px_rgba(0,0,0,0.18)]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="overwrite-title" className="label-strong">Replace your current team?</h2>
            <p className="mt-2 text-sm leading-relaxed text-fg-dim">
              Loading <span className="font-medium text-fg">{pendingTemplate.name}</span> replaces every
              Pokémon on your team. You can&apos;t undo this.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setPendingTemplate(null)} className="btn">
                Keep my team
              </button>
              <button
                type="button"
                onClick={() => confirmAndLoad(pendingTemplate)}
                className="btn border-alert bg-alert text-panel hover:border-alert"
              >
                Replace team
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
