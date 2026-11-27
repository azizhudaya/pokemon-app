"use client";

import { Panel } from "@/components/ui/panel";
import { TypeBadge } from "@/components/ui/type-badge";
import type { TeamAnalytics } from "@/features/analytics/use-team-analytics";

interface WeaknessAlertsPanelProps {
  analytics: TeamAnalytics;
}

export function WeaknessAlertsPanel({ analytics }: WeaknessAlertsPanelProps) {
  const { alerts } = analytics;
  const active = alerts.length > 0;

  return (
    <Panel
      label="Shared weaknesses"
      meta={active ? `${alerts.length} to watch` : "None"}
    >
      <div className="px-5 pb-5" role="region" aria-live="polite">
        {active ? (
          <ul className="flex flex-col gap-2">
            {alerts.map((alert) => {
              const critical = alert.severity === "critical";
              return (
                <li
                  key={alert.attackingType}
                  role="alert"
                  className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-3 py-2.5 animate-slide-up ${
                    critical ? "bg-alert/5" : "bg-warn/5"
                  }`}
                >
                  <TypeBadge type={alert.attackingType} size="sm" />
                  <span className={`text-sm ${critical ? "text-alert" : "text-fg"}`}>
                    <span className="mono">{alert.count}</span> Pokémon are weak to it
                    {critical ? ", one takes 4×" : ""}
                  </span>
                  <span className="ml-auto text-caption text-fg-muted">
                    Slot{alert.slotIndices.length > 1 ? "s" : ""}{" "}
                    <span className="mono">{alert.slotIndices.map((i) => i + 1).join(", ")}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-fg-muted">
            No attacking type hits three or more of your Pokémon super-effectively.
          </p>
        )}
      </div>
    </Panel>
  );
}
