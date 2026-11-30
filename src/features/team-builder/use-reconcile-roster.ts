"use client";

import { useEffect } from "react";
import { useRegulationData } from "@/lib/regulation/use-regulation-data";
import { reconcileSlot } from "@/lib/regulation/validate";
import { useGameMode } from "@/store/game-mode-context";
import { useTeamStore } from "@/store/team-store";

/**
 * Saved teams, templates, share links and imports can all carry a Mega
 * Evolution the regulation can't perform. Fixes them once the data is in.
 */
export function useReconcileRoster() {
  const champions = useGameMode() === "champions";
  const dex = useRegulationData().dex;
  const roster = useTeamStore((state) => state.roster);
  const loadTeam = useTeamStore((state) => state.loadTeam);

  useEffect(() => {
    if (!champions || !dex) return;
    const fixed = roster.map((slot) => reconcileSlot(dex, slot));
    if (fixed.some((slot, i) => slot !== roster[i])) loadTeam(fixed);
  }, [champions, dex, roster, loadTeam]);
}
