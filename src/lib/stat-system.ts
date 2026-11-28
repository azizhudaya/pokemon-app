import type { BaseStats, StatKey } from "@/types/pokemon";
import type { EVSpread, GameMode, Nature, TeamSlot } from "@/types/team";
import { calculateHp, calculateStat, computeFinalStats, natureMultiplierFor, type ComputedStats } from "./stat-calc";

/**
 * How a game spends training on stats.
 *
 * - Scarlet & Violet: EVs, 0–252 per stat, 510 total, stored in `slot.evs`.
 * - Pokémon Champions: stat points (SP), 0–32 per stat, 66 total, at a fixed
 *   level 50 with perfect IVs. Each point adds exactly +1 to the stat.
 *   Stored in the same `slot.evs` field of the Champions team.
 *
 * Champions formula (verified against in-game team screens):
 *   HP    = floor((2·Base + 31) · 50 / 100) + 60 + SP
 *   Other = floor((floor((2·Base + 31) · 50 / 100) + 5 + SP) · Nature)
 */
export interface StatSystem {
  kind: "ev" | "sp";
  /** Short unit name shown in the UI. */
  unit: "EVs" | "SP";
  perStatMax: number;
  totalMax: number;
  /** Smallest useful increment in the editor. */
  step: number;
  compute(base: BaseStats, points: EVSpread, nature: Nature, level: number): ComputedStats;
  computeStat(stat: StatKey, base: number, points: number, nature: Nature, level: number): number;
}

export const STAT_KEYS: StatKey[] = ["hp", "attack", "defense", "specialAttack", "specialDefense", "speed"];

const CHAMPIONS_LEVEL = 50;
const IV = 31;

function championsStat(stat: StatKey, base: number, sp: number, nature: Nature): number {
  const core = Math.floor(((2 * base + IV) * CHAMPIONS_LEVEL) / 100);
  if (stat === "hp") return core + CHAMPIONS_LEVEL + 10 + sp;
  return Math.floor((core + 5 + sp) * natureMultiplierFor(nature, stat));
}

function mapStats(fn: (k: StatKey) => number): EVSpread {
  return {
    hp: fn("hp"),
    attack: fn("attack"),
    defense: fn("defense"),
    specialAttack: fn("specialAttack"),
    specialDefense: fn("specialDefense"),
    speed: fn("speed"),
  };
}

const SP_SYSTEM: StatSystem = {
  kind: "sp",
  unit: "SP",
  perStatMax: 32,
  totalMax: 66,
  step: 1,
  computeStat: (stat, base, points, nature) => championsStat(stat, base, points, nature),
  compute: (base, points, nature) => mapStats((k) => championsStat(k, base[k], points[k], nature)),
};

const EV_SYSTEM: StatSystem = {
  kind: "ev",
  unit: "EVs",
  perStatMax: 252,
  totalMax: 510,
  step: 4,
  computeStat: (stat, base, points, nature, level) =>
    stat === "hp"
      ? calculateHp(base, points, level)
      : calculateStat(base, points, level, natureMultiplierFor(nature, stat)),
  compute: (base, points, nature, level) => computeFinalStats(base, points, nature, level),
};

export function statSystemFor(mode: GameMode): StatSystem {
  return mode === "champions" ? SP_SYSTEM : EV_SYSTEM;
}

export function totalPoints(points: EVSpread): number {
  return STAT_KEYS.reduce((sum, k) => sum + points[k], 0);
}

/** 8 EVs = 1 stat point at level 50, capped at 32 per stat and 66 in total. */
export function evsToStatPoints(evs: EVSpread): EVSpread {
  const out = mapStats((k) => Math.min(SP_SYSTEM.perStatMax, Math.ceil(evs[k] / 8)));
  // Trim any overflow from the smallest non-zero stats first, so the
  // spread's main investments survive.
  let over = totalPoints(out) - SP_SYSTEM.totalMax;
  for (const k of [...STAT_KEYS].sort((a, b) => out[a] - out[b])) {
    if (over <= 0) break;
    const cut = Math.min(out[k], over);
    out[k] -= cut;
    over -= cut;
  }
  return out;
}

/** 1 stat point = 8 EVs, capped at 252; used when exporting to Showdown. */
export function statPointsToEvs(points: EVSpread): EVSpread {
  return mapStats((k) => Math.min(EV_SYSTEM.perStatMax, points[k] * 8));
}

/**
 * Brings a slot onto its game's scale. Champions slots that still carry EVs
 * (older saves, Showdown imports, share links) are converted to stat points.
 * Returns the same object when nothing changes.
 */
export function normalizeSlotForMode(slot: TeamSlot, mode: GameMode): TeamSlot {
  if (mode !== "champions") return slot;
  const isEvScale =
    STAT_KEYS.some((k) => slot.evs[k] > SP_SYSTEM.perStatMax) ||
    totalPoints(slot.evs) > SP_SYSTEM.totalMax;
  return isEvScale ? { ...slot, evs: evsToStatPoints(slot.evs) } : slot;
}
