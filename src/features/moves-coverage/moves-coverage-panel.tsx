"use client";

import { Panel } from "@/components/ui/panel";
import { TypeIcon } from "@/components/ui/type-icon";
import { POKEMON_TYPES } from "@/types/pokemon";
import type { TeamAnalytics } from "@/features/analytics/use-team-analytics";

interface MovesCoveragePanelProps {
  analytics: TeamAnalytics;
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function MovesCoveragePanel({ analytics }: MovesCoveragePanelProps) {
  const { movesCoverage } = analytics;
  const { countByType, gaps, totalOffensiveMoves } = movesCoverage;

  const covered = POKEMON_TYPES.length - gaps.length;

  return (
    <Panel label="Move coverage" meta={`${covered} of ${POKEMON_TYPES.length} types hit super-effectively`}>
      <div className="flex flex-col gap-4 px-5 pb-5">
        <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {POKEMON_TYPES.map((type) => {
            const count = countByType[type];
            const isGap = count === 0;
            return (
              <li
                key={type}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${
                  isGap ? "bg-void text-fg-muted" : "text-fg"
                }`}
              >
                <TypeIcon type={type} size={18} className={isGap ? "opacity-35 grayscale" : ""} />
                <span className="min-w-0 flex-1 truncate">{cap(type)}</span>
                <span className={`mono text-caption ${isGap ? "" : "font-medium"}`}>
                  {isGap ? "–" : `${count}`}
                </span>
              </li>
            );
          })}
        </ul>

        {totalOffensiveMoves === 0 ? (
          <p className="rounded-xl bg-void px-3 py-2.5 text-sm text-fg-muted">
            Pick some attacking moves to see what your team can hit.
          </p>
        ) : gaps.length > 0 ? (
          <p className="rounded-xl bg-warn/5 px-3 py-2.5 text-sm text-warn">
            Nothing on your team hits {gaps.map(cap).join(", ")} super-effectively.
          </p>
        ) : (
          <p className="rounded-xl bg-accent/5 px-3 py-2.5 text-sm text-accent">
            Your moves hit every type super-effectively.
          </p>
        )}
      </div>
    </Panel>
  );
}
