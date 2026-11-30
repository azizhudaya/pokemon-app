"use client";

import { useGameItems } from "@/features/pokemon-data/hooks";
import { humanizeSlug } from "@/lib/pokeapi/display";
import type { TeamSlot } from "@/types/team";
import { TeamWarning } from "./team-warning";

/** Items held by more than one Pokémon, with how many hold each. */
function duplicateItems(roster: readonly TeamSlot[]): [string, number][] {
  const holders = new Map<string, number>();
  for (const { speciesId, item } of roster) {
    if (speciesId !== null && item) holders.set(item, (holders.get(item) ?? 0) + 1);
  }
  return [...holders].filter(([, count]) => count > 1);
}

export function DuplicateItemWarning({ roster }: { roster: readonly TeamSlot[] }) {
  const items = useGameItems();
  const duplicates = duplicateItems(roster);
  if (duplicates.length === 0) return null;

  const held = duplicates.map(([slug, count]) => {
    const name = items.find((item) => item.id === slug)?.displayName ?? humanizeSlug(slug);
    return `${name} is held by ${count} Pokémon`;
  });

  return (
    <TeamWarning>
      No two Pokémon can hold the same item. {held.join("; ")}.
    </TeamWarning>
  );
}
