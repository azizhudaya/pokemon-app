"use client";

import { useMemo } from "react";
import { useTeamStore } from "@/store/team-store";
import { useGameMode } from "@/store/game-mode-context";
import { useRosterSpecies, useMoves } from "@/features/pokemon-data/hooks";
import {
  computeSynergyMatrix,
  type MatrixDefender,
  type SynergyMatrix,
} from "@/features/synergy-matrix/calc";
import {
  computeDamageCategoryBreakdown,
  type DamageCategoryBreakdown,
} from "@/features/damage-category/calc";
import {
  computeMovesCoverage,
  type MovesCoverage,
} from "@/features/moves-coverage/calc";
import {
  computeWeaknessAlerts,
  type WeaknessAlert,
} from "@/features/weakness-alerts/calc";
import { getEffectiveSlot } from "@/lib/game-mode/effective-slot";
import type { MoveInfo, PokemonSpecies } from "@/types/pokemon";

export interface TeamAnalytics {
  matrix: SynergyMatrix;
  damageCategory: DamageCategoryBreakdown;
  movesCoverage: MovesCoverage;
  alerts: WeaknessAlert[];
  filledSlotCount: number;
  speciesBySlot: (PokemonSpecies | undefined)[];
  moves: MoveInfo[];
  pendingMoves: number;
}

export function useTeamAnalytics(): TeamAnalytics {
  const roster = useTeamStore((state) => state.roster);
  const gameMode = useGameMode();

  const speciesQueries = useRosterSpecies(roster.map((slot) => slot.speciesId));
  const speciesBySlot = speciesQueries.map((query) => query.data);

  const allMoveNames = roster.flatMap((slot) =>
    slot.moves.filter((move): move is string => Boolean(move)),
  );
  const moveQueries = useMoves(allMoveNames);
  const moves = moveQueries
    .map((query) => query.data)
    .filter((move): move is MoveInfo => Boolean(move));
  const pendingMoves = moveQueries.filter((q) => q.isLoading).length;

  return useMemo(() => {
    const defenders: MatrixDefender[] = [];
    for (let i = 0; i < roster.length; i += 1) {
      const slot = roster[i];
      const species = speciesBySlot[i];
      if (!slot.speciesId || !species) continue;

      const effective = getEffectiveSlot(slot, species, gameMode);
      defenders.push({
        slotIndex: i,
        speciesName: effective.megaEvolved
          ? `Mega ${species.displayName}`
          : species.displayName,
        types: effective.types,
        ability: effective.ability,
        teraType: gameMode === "sv" ? slot.teraType : null,
      });
    }

    const matrix = computeSynergyMatrix(defenders);
    const damageCategory = computeDamageCategoryBreakdown(moves);
    const movesCoverage = computeMovesCoverage(moves);
    const alerts = computeWeaknessAlerts(matrix);

    return {
      matrix,
      damageCategory,
      movesCoverage,
      alerts,
      filledSlotCount: defenders.length,
      speciesBySlot,
      moves,
      pendingMoves,
    };
  }, [roster, speciesBySlot, moves, pendingMoves, gameMode]);
}
