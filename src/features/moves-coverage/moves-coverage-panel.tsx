"use client";

import { Panel } from "@/components/ui/panel";
import { TypeBadge } from "@/components/ui/type-badge";
import { POKEMON_TYPES } from "@/types/pokemon";
import type { TeamAnalytics } from "@/features/analytics/use-team-analytics";

interface MovesCoveragePanelProps {
  analytics: TeamAnalytics;
}

export function MovesCoveragePanel({ analytics }: MovesCoveragePanelProps) {
  const { movesCoverage } = analytics;
  const { countByType, gaps, totalOffensiveMoves } = movesCoverage;

  const covered = POKEMON_TYPES.length - gaps.length;

  return (
    <Panel label="MOVES COVERAGE" meta={`${covered}/${POKEMON_TYPES.length} TYPES`}>
      <div className="p-4 flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-1.5">
          {POKEMON_TYPES.map((type) => {
            const count = countByType[type];
            const isGap = count === 0;
            return (
              <div
                key={type}
                className={`flex items-center justify-between px-2 py-1 border ${
                  isGap
                    ? "border-alert/30 bg-alert/5"
                    : "border-hairline bg-void"
                }`}
              >
                <TypeBadge type={type} size="xs" />
                <span
                  className={`mono text-[11px] tabular-nums ml-1 ${
                    isGap
                      ? "text-alert"
                      : count >= 3
                      ? "text-accent"
                      : "text-fg-dim"
                  }`}
                >
                  {isGap ? "—" : `×${count}`}
                </span>
              </div>
            );
          })}
        </div>

        {totalOffensiveMoves === 0 ? (
          <div className="mono text-[12px] tracking-wider uppercase px-3 py-2 border border-warn/30 bg-warn/5 text-warn">
            ! No offensive moves selected yet.
          </div>
        ) : gaps.length > 0 ? (
          <div className="mono text-[12px] tracking-wider uppercase px-3 py-2 border border-warn/30 bg-warn/5 text-warn">
            ! {gaps.length} type{gaps.length > 1 ? "s" : ""} with no super-effective coverage.
          </div>
        ) : (
          <div className="mono text-[12px] tracking-wider uppercase px-3 py-2 border border-accent/20 bg-accent/5 text-accent">
            ✓ Full type coverage across all {POKEMON_TYPES.length} types.
          </div>
        )}
      </div>
    </Panel>
  );
}
