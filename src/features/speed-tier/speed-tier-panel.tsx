"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { useTeamStore } from "@/store/team-store";
import { useGameMode } from "@/store/game-mode-context";
import { Panel } from "@/components/ui/panel";
import { buildSpeedTierData } from "./calc";
import type { TeamAnalytics } from "@/features/analytics/use-team-analytics";

// F-AV-04: Recharts is heavy; dynamic import keeps initial load fast.
const SpeedTierChart = dynamic(() => import("./speed-tier-chart"), {
  ssr: false,
  loading: () => (
    <div className="p-6 text-center">
      <span className="text-sm text-fg-muted">Loading chart…</span>
    </div>
  ),
});

interface SpeedTierPanelProps {
  analytics: TeamAnalytics;
}

export function SpeedTierPanel({ analytics }: SpeedTierPanelProps) {
  const roster = useTeamStore((state) => state.roster);
  const gameMode = useGameMode();
  const rows = useMemo(
    () => buildSpeedTierData(roster, analytics.speciesBySlot, gameMode),
    [roster, analytics.speciesBySlot, gameMode],
  );

  const hasTeam = analytics.filledSlotCount > 0;

  return (
    <Panel
      label="Speed tiers"
      meta={hasTeam ? "Your team, green, against 8 common threats" : "8 common threats"}
    >
      <div className="px-3 pb-4">
        <SpeedTierChart rows={rows} />
      </div>
    </Panel>
  );
}
