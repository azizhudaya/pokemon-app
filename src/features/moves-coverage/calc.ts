import { POKEMON_TYPES, type PokemonType } from "@/types/pokemon";
import { TYPE_CHART } from "@/lib/type-effectiveness";
import type { MoveInfo } from "@/types/pokemon";

export interface MovesCoverage {
  /** For each defending type: how many offensive moves on the team hit it 2× */
  countByType: Record<PokemonType, number>;
  /** Defending types with zero SE coverage */
  gaps: PokemonType[];
  totalOffensiveMoves: number;
}

export function computeMovesCoverage(moves: readonly MoveInfo[]): MovesCoverage {
  const offensiveMoves = moves.filter((m) => m.category !== "status" && m.power !== null);
  const totalOffensiveMoves = offensiveMoves.length;

  const countByType = Object.fromEntries(
    POKEMON_TYPES.map((t) => [t, 0]),
  ) as Record<PokemonType, number>;

  for (const move of offensiveMoves) {
    for (const defender of POKEMON_TYPES) {
      if (TYPE_CHART[move.type][defender] >= 2) {
        countByType[defender] += 1;
      }
    }
  }

  const gaps = POKEMON_TYPES.filter((t) => countByType[t] === 0);

  return { countByType, gaps, totalOffensiveMoves };
}
