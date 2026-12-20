"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTeamStore } from "@/store/team-store";
import { useGameMode } from "@/store/game-mode-context";
import { useRegulationData } from "@/lib/regulation/use-regulation-data";
import { formatShowdownTeam } from "./formatter";
import { parseShowdownTeam } from "./parser";
import { CloseButton } from "@/components/ui/close-button";
import { Segmented } from "@/components/ui/segmented";

interface ShowdownModalProps {
  open: boolean;
  onClose: () => void;
}

type Tab = "export" | "import";

export function ShowdownModal({ open, onClose }: ShowdownModalProps) {
  const roster = useTeamStore((state) => state.roster);
  const loadTeam = useTeamStore((state) => state.loadTeam);

  const [tab, setTab] = useState<Tab>("export");
  const [importText, setImportText] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const gameMode = useGameMode();
  const regulation = useRegulationData().dex;
  const dex = gameMode === "champions" ? regulation : undefined;
  // Champions text can't be read until the names it maps to have loaded.
  const ready = gameMode !== "champions" || dex !== undefined;
  const exportText = useMemo(
    () => formatShowdownTeam(roster, gameMode, dex),
    [roster, gameMode, dex],
  );

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(exportText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  }, [exportText]);

  const handleImport = useCallback(() => {
    const result = parseShowdownTeam(importText, dex);
    setWarnings(result.warnings);
    if (result.slots.length > 0) {
      loadTeam(result.slots);
    }
  }, [importText, dex, loadTeam]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  const [trackedOpen, setTrackedOpen] = useState(open);
  if (trackedOpen !== open) {
    setTrackedOpen(open);
    if (!open) {
      setWarnings([]);
      setImportText("");
      setCopied(false);
    }
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Showdown import and export"
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="panel flex max-h-[85vh] w-full max-w-2xl flex-col shadow-[0_24px_64px_rgba(0,0,0,0.18)] animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="panel-header pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="label-strong">Pokémon Showdown</h2>
            <Segmented role="tablist" aria-label="Direction">
              {(["export", "import"] as Tab[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  role="tab"
                  aria-selected={tab === option}
                  onClick={() => setTab(option)}
                >
                  {option === "export" ? "Export" : "Import"}
                </button>
              ))}
            </Segmented>
          </div>
          <CloseButton onClick={onClose} />
        </header>
        {tab === "export" ? (
          <div className="flex min-h-0 flex-col gap-3 px-5 pb-5 pt-2">
            <p className="text-caption text-fg-muted">Paste this into Showdown&apos;s teambuilder with Import from text.</p>
            <textarea
              readOnly
              value={exportText}
              className="field mono h-72 resize-none p-3 text-[13px] leading-relaxed"
              aria-label="Showdown export text"
            />
            <div className="flex justify-end">
              <button type="button" onClick={handleCopy} className="btn btn-primary">
                {copied ? "Copied" : "Copy text"}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-col gap-3 px-5 pb-5 pt-2">
            <p className="text-caption text-fg-muted">Paste a team exported from Showdown. It replaces your current team.</p>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={"Garchomp @ Choice Scarf\nAbility: Rough Skin\n- Earthquake"}
              className="field mono h-64 resize-none p-3 text-[13px] leading-relaxed"
              aria-label="Showdown import text"
            />
            {warnings.length > 0 ? (
              <ul className="flex flex-col gap-0.5 rounded-xl bg-warn/5 px-3 py-2 text-caption text-warn">
                {warnings.map((warning, i) => (
                  <li key={i}>{warning}</li>
                ))}
              </ul>
            ) : null}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleImport}
                disabled={!ready || importText.trim().length === 0}
                className="btn btn-primary"
              >
                Import team
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
