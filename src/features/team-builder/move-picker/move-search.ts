/** Searching, describing and stepping through the move list. */
import { notLegalAside } from "@/lib/regulation";
import { humanizeSlug } from "@/lib/pokeapi/display";
import type { DamageCategory, MoveInfo } from "@/types/pokemon";

export const CATEGORY_NAME: Record<DamageCategory, string> = {
  physical: "Physical",
  special: "Special",
  status: "Status",
};

const NONE = "—";

export function powerLabel({ power }: MoveInfo): string {
  return power === null ? NONE : String(power);
}

/** A number; "∞" for an attack that can't miss; a dash where accuracy means nothing. */
export function accuracyLabel({ accuracy, category }: MoveInfo): string {
  if (typeof accuracy === "number") return String(accuracy);
  return accuracy === "never-miss" && category !== "status" ? "∞" : NONE;
}

/** The whole option as one sentence, for screen readers. */
export function describeMove(move: MoveInfo, illegalIn?: string): string {
  const { displayName, type, category, power, accuracy, pp, shortDesc } = move;
  const facts = [displayName, humanizeSlug(type), CATEGORY_NAME[category]];
  if (power !== null) facts.push(`power ${power}`);
  if (typeof accuracy === "number") facts.push(`accuracy ${accuracy}`);
  else if (accuracy === "never-miss" && category !== "status") facts.push("never misses");
  facts.push(`${pp} PP`);
  if (illegalIn) facts.push(notLegalAside(illegalIn));
  return `${facts.join(", ")}. ${shortDesc ?? ""}`.trim();
}

/** Lower is better; `undefined` is no match. */
function rank(move: MoveInfo, query: string): number | undefined {
  const name = move.displayName.toLowerCase();
  if (name.startsWith(query)) return 0;
  if (name.includes(query)) return 1;
  if (move.type === query) return 2;
  if (move.shortDesc?.toLowerCase().includes(query)) return 3;
  return undefined;
}

/**
 * Matches by name start, name, exact type, then effect text. Moves of equal
 * rank keep the order they came in (type, then name).
 */
export function searchMoves(moves: readonly MoveInfo[], query: string): MoveInfo[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return [...moves];
  return moves
    .map((move) => ({ move, rank: rank(move, wanted) }))
    .filter((m): m is { move: MoveInfo; rank: number } => m.rank !== undefined)
    .sort((a, b) => a.rank - b.rank)
    .map((m) => m.move);
}

const PAGE = 7;

const STEPS: Record<string, (at: number, last: number) => number> = {
  ArrowDown: (at) => at + 1,
  ArrowUp: (at) => at - 1,
  PageDown: (at) => at + PAGE,
  PageUp: (at) => at - PAGE,
  Home: () => 0,
  End: (_, last) => last,
};

/** Where a navigation key takes the highlight; `undefined` for other keys. */
export function stepKey(
  keys: readonly string[],
  current: string | null | undefined,
  pressed: string,
): string | undefined {
  const step = STEPS[pressed];
  if (!step || keys.length === 0) return undefined;
  const last = keys.length - 1;
  const at = Math.max(keys.indexOf(current ?? ""), 0);
  return keys[Math.min(Math.max(step(at, last), 0), last)];
}
