import type { EVSpread, GameMode, TeamSlot } from "@/types/team";
import { statPointsToEvs } from "@/lib/stat-system";
import { humanizeSlug } from "@/lib/pokeapi/display";
import { findMega, type RegulationDex } from "@/lib/regulation";

const EV_ORDER: Array<[keyof EVSpread, string]> = [
  ["hp", "HP"],
  ["attack", "Atk"],
  ["defense", "Def"],
  ["specialAttack", "SpA"],
  ["specialDefense", "SpD"],
  ["speed", "Spe"],
];

function formatEvs(evs: EVSpread): string | null {
  const parts = EV_ORDER.filter(([key]) => evs[key] > 0).map(
    ([key, label]) => `${evs[key]} ${label}`,
  );
  return parts.length === 0 ? null : parts.join(" / ");
}

function titleCase(type: string): string {
  return type.length === 0 ? type : type[0].toUpperCase() + type.slice(1);
}

/**
 * The words for one slot. With a regulation these are Showdown's own names (a
 * Mega Evolved slot is written as the Mega); without, the saved values.
 */
function namesFor(slot: TeamSlot & { speciesName: string }, dex?: RegulationDex) {
  if (!dex) {
    return {
      species: humanizeSlug(slot.speciesName),
      item: slot.item,
      ability: slot.ability,
      move: humanizeSlug,
    };
  }
  const species = slot.speciesId === null ? undefined : dex.speciesById.get(slot.speciesId);
  const mega = slot.megaEvolved ? findMega(dex, slot.speciesId, slot.item) : undefined;
  return {
    species: mega?.showdownName ?? species?.showdownName ?? humanizeSlug(slot.speciesName),
    item: slot.item && (dex.itemsBySlug.get(slot.item)?.name ?? humanizeSlug(slot.item)),
    ability:
      slot.ability &&
      (species?.abilities.find((a) => a.slug === slot.ability)?.name ?? humanizeSlug(slot.ability)),
    move: (slug: string) => dex.moves.get(slug)?.displayName ?? humanizeSlug(slug),
  };
}

export function formatShowdownSlot(
  slot: TeamSlot,
  gameMode: GameMode = "sv",
  dex?: RegulationDex,
): string | null {
  const { speciesName } = slot;
  if (!speciesName) return null;
  const names = namesFor({ ...slot, speciesName }, dex);
  const lines: string[] = [];

  lines.push(names.item ? `${names.species} @ ${names.item}` : names.species);

  if (names.ability) lines.push(`Ability: ${names.ability}`);
  if (slot.level !== 50) lines.push(`Level: ${slot.level}`);
  if (slot.teraType) lines.push(`Tera Type: ${titleCase(slot.teraType)}`);

  // Showdown speaks EVs; Champions stat points are converted (1 SP = 8 EVs).
  const evs = formatEvs(gameMode === "champions" ? statPointsToEvs(slot.evs) : slot.evs);
  if (evs) lines.push(`EVs: ${evs}`);
  if (slot.nature !== "Hardy") lines.push(`${slot.nature} Nature`);

  for (const move of slot.moves) {
    if (!move) continue;
    lines.push(`- ${names.move(move)}`);
  }

  return lines.join("\n");
}

export function formatShowdownTeam(
  roster: readonly TeamSlot[],
  gameMode: GameMode = "sv",
  dex?: RegulationDex,
): string {
  return roster
    .map((slot) => formatShowdownSlot(slot, gameMode, dex))
    .filter((text): text is string => text !== null)
    .join("\n\n");
}
