"use client";

import { useTeamAnalytics } from "./use-team-analytics";
import { WeaknessAlertsPanel } from "@/features/weakness-alerts/weakness-alerts-panel";
import { SynergyMatrixPanel } from "@/features/synergy-matrix/synergy-matrix-panel";
import { MovesCoveragePanel } from "@/features/moves-coverage/moves-coverage-panel";
import { SpeedTierPanel } from "@/features/speed-tier/speed-tier-panel";

/**
 * Speed tiers are dormant for now: the panel and its code stay in place,
 * just not rendered. Flip to true to bring it back.
 */
const SHOW_SPEED_TIERS = false;

export function AnalyticsColumn() {
  const analytics = useTeamAnalytics();
  return (
    <div className="flex flex-col gap-4">
      <WeaknessAlertsPanel analytics={analytics} />
      <SynergyMatrixPanel analytics={analytics} />
      <MovesCoveragePanel analytics={analytics} />
      {SHOW_SPEED_TIERS ? <SpeedTierPanel analytics={analytics} /> : null}
    </div>
  );
}
