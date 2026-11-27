"use client";

import { Panel } from "@/components/ui/panel";
import { TypeBadge } from "@/components/ui/type-badge";
import type { TypeColumnSummary } from "./calc";
import type { TeamAnalytics } from "@/features/analytics/use-team-analytics";

interface SynergyMatrixPanelProps {
  analytics: TeamAnalytics;
}

export function SynergyMatrixPanel({ analytics }: SynergyMatrixPanelProps) {
  const { matrix, filledSlotCount } = analytics;

  return (
    <Panel
      label="Type matchups"
      meta={filledSlotCount > 0 ? `How your ${filledSlotCount} Pokémon take each attack` : undefined}
      bodyClassName="overflow-x-auto"
    >
      {filledSlotCount === 0 ? (
        <p className="px-5 pb-5 text-sm text-fg-muted">Add a Pokémon to see how it takes each attacking type.</p>
      ) : (
        <table className="w-full min-w-[440px] border-collapse text-sm">
          <thead>
            <tr className="text-caption text-fg-muted">
              <th scope="col" className="sticky left-0 z-10 bg-panel py-2 pl-5 pr-2 text-left font-medium">Attack</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Immune</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Resist</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Neutral</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Weak</th>
              <th scope="col" className="py-2 pl-2 pr-5 text-right font-medium">4×</th>
            </tr>
          </thead>
          <tbody>
            {matrix.columns.map((column) => (
              <MatrixRow key={column.attackingType} column={column} slotTotal={filledSlotCount} />
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}

function MatrixRow({
  column,
  slotTotal,
}: {
  column: TypeColumnSummary;
  slotTotal: number;
}) {
  const neutral = slotTotal - column.immuneCount - column.resistCount - column.weakCount;
  const isMajorWeak = column.weakCount >= 3;
  const hasDoubleWeak = column.doubleWeakCount > 0;

  return (
    <tr className={`border-t border-hairline ${isMajorWeak ? "bg-alert/5" : ""}`}>
      <th scope="row" className={`sticky left-0 z-10 py-1.5 pl-5 pr-2 text-left font-normal ${isMajorWeak ? "bg-[color-mix(in_srgb,var(--alert)_5%,white)]" : "bg-panel"}`}>
        <TypeBadge type={column.attackingType} size="xs" variant="outline" />
      </th>
      <Cell value={column.immuneCount} tone="good" />
      <Cell value={column.resistCount} tone="good" />
      <Cell value={neutral} tone="neutral" />
      <Cell value={column.weakCount} tone={isMajorWeak ? "bad" : column.weakCount > 0 ? "warn" : "neutral"} />
      <Cell value={column.doubleWeakCount} tone={hasDoubleWeak ? "bad" : "neutral"} last />
    </tr>
  );
}

function Cell({
  value,
  tone,
  last,
}: {
  value: number;
  tone: "good" | "warn" | "bad" | "neutral";
  last?: boolean;
}) {
  const color =
    value === 0
      ? "text-hairline-strong"
      : tone === "good"
        ? "text-accent font-medium"
        : tone === "warn"
          ? "text-warn font-medium"
          : tone === "bad"
            ? "text-alert font-semibold"
            : "text-fg-dim";
  return (
    <td className={`mono py-1.5 text-right ${last ? "pl-2 pr-5" : "px-2"} ${color}`}>
      {value === 0 ? "–" : value}
    </td>
  );
}
