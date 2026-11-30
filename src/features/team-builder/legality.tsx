"use client";

/** How saved data the regulation doesn't allow is pointed out. */
import { TriangleAlert } from "lucide-react";
import { useMoves } from "@/features/pokemon-data/hooks";
import { notLegalAside } from "@/lib/regulation";
import { humanizeSlug } from "@/lib/pokeapi/display";
import type { SlotDetails } from "./use-slot-details";

export function WarningIcon() {
  return <TriangleAlert size={13} strokeWidth={2} aria-hidden className="shrink-0 text-warn" />;
}

/** The same note for screen readers, appended to the flagged text. */
export function HiddenNote({ regulation }: { regulation: string }) {
  return <span className="sr-only">, {notLegalAside(regulation)}</span>;
}

/** Everything wrong with one slot, spelled out above its editor. */
export function SlotIssuesNotice({ details }: { details: SlotDetails }) {
  const { issues, regulationLabel, displayName, abilityName, itemName } = details;
  const moves = useMoves(issues.moves);
  if (!issues.any || !regulationLabel) return null;

  const problems = issues.species
    ? [
        `${displayName} isn't legal in ${regulationLabel}. Its saved build is kept until you pick another Pokémon.`,
      ]
    : [];
  if (issues.ability) problems.push(`${displayName} can't have ${abilityName} in ${regulationLabel}`);
  if (issues.item) problems.push(`${itemName} isn't available in ${regulationLabel}`);
  issues.moves.forEach((move, i) => {
    const name = moves[i]?.data?.displayName ?? humanizeSlug(move);
    problems.push(`${displayName} can't use ${name} in ${regulationLabel}`);
  });

  return (
    <div
      role="status"
      aria-label="Build problems"
      className="mx-5 mb-4 flex gap-2.5 rounded-xl border border-warn/30 bg-warn/5 px-3 py-2.5 text-caption text-warn"
    >
      <WarningIcon />
      <ul className="flex flex-col gap-1">
        {problems.map((problem, i) => (
          <li key={i}>{problem}</li>
        ))}
      </ul>
    </div>
  );
}
