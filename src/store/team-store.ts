"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { PokemonType } from "@/types/pokemon";
import type { EVPresetId, EVSpread, GameMode, Nature, TeamSlot } from "@/types/team";
import { useGameMode } from "./game-mode-context";
import { normalizeSlotForMode } from "@/lib/stat-system";

export const TEAM_SIZE = 6;

const EMPTY_EVS: EVSpread = {
  hp: 0,
  attack: 0,
  defense: 0,
  specialAttack: 0,
  specialDefense: 0,
  speed: 0,
};

export function createEmptySlot(): TeamSlot {
  return {
    speciesId: null,
    speciesName: null,
    nickname: null,
    ability: null,
    item: null,
    teraType: null,
    moves: [null, null, null, null],
    nature: "Hardy",
    evPresetId: "custom",
    evs: EMPTY_EVS,
    level: 50,
    megaEvolved: false,
  };
}

function createEmptyRoster(): TeamSlot[] {
  return Array.from({ length: TEAM_SIZE }, () => createEmptySlot());
}

export interface TeamState {
  roster: TeamSlot[];
  setSpecies: (index: number, payload: { id: number; name: string } | null) => void;
  setAbility: (index: number, ability: string | null) => void;
  setItem: (index: number, item: string | null) => void;
  setTeraType: (index: number, teraType: PokemonType | null) => void;
  setMegaEvolved: (index: number, value: boolean) => void;
  setMove: (slotIndex: number, moveIndex: number, move: string | null) => void;
  setNature: (index: number, nature: Nature) => void;
  setEVPreset: (index: number, preset: { id: EVPresetId; nature: Nature; evs: EVSpread }) => void;
  /** Hand-tuned EVs (Scarlet & Violet) or stat points (Champions). */
  setStatPoints: (index: number, evs: EVSpread) => void;
  clearSlot: (index: number) => void;
  clearTeam: () => void;
  loadTeam: (roster: TeamSlot[]) => void;
}

function createTeamStore(gameMode: GameMode) {
  return create<TeamState>()(
    persist(
      (set) => ({
        roster: createEmptyRoster(),

        setSpecies: (index, payload) =>
          set((state) => {
            const next = [...state.roster];
            next[index] = payload === null
              ? createEmptySlot()
              : { ...createEmptySlot(), speciesId: payload.id, speciesName: payload.name };
            return { roster: next };
          }),

        setAbility: (index, ability) =>
          set((state) => {
            const next = [...state.roster];
            next[index] = { ...next[index], ability };
            return { roster: next };
          }),

        setItem: (index, item) =>
          set((state) => {
            const next = [...state.roster];
            next[index] = { ...next[index], item, megaEvolved: false };
            return { roster: next };
          }),

        setTeraType: (index, teraType) =>
          set((state) => {
            const next = [...state.roster];
            next[index] = { ...next[index], teraType };
            return { roster: next };
          }),

        setMegaEvolved: (index, value) =>
          set((state) => {
            const next = [...state.roster];
            next[index] = { ...next[index], megaEvolved: value };
            return { roster: next };
          }),

        setMove: (slotIndex, moveIndex, move) =>
          set((state) => {
            const next = [...state.roster];
            const slot = next[slotIndex];
            const moves = [...slot.moves];
            moves[moveIndex] = move;
            next[slotIndex] = { ...slot, moves };
            return { roster: next };
          }),

        setNature: (index, nature) =>
          set((state) => {
            const next = [...state.roster];
            next[index] = { ...next[index], nature, evPresetId: "custom" };
            return { roster: next };
          }),

        setEVPreset: (index, preset) =>
          set((state) => {
            const next = [...state.roster];
            next[index] = { ...next[index], evPresetId: preset.id, nature: preset.nature, evs: preset.evs };
            return { roster: next };
          }),

        setStatPoints: (index, evs) =>
          set((state) => {
            const next = [...state.roster];
            next[index] = { ...next[index], evPresetId: "custom", evs };
            return { roster: next };
          }),

        clearSlot: (index) =>
          set((state) => {
            const next = [...state.roster];
            next[index] = createEmptySlot();
            return { roster: next };
          }),

        clearTeam: () => set({ roster: createEmptyRoster() }),

        loadTeam: (roster) => {
          const normalized = roster.map((slot) => normalizeSlotForMode(slot, gameMode));
          while (normalized.length < TEAM_SIZE) normalized.push(createEmptySlot());
          set({ roster: normalized.slice(0, TEAM_SIZE) });
        },
      }),
      {
        name: `vgc-analyzer:team:${gameMode}`,
        storage: createJSONStorage(() => localStorage),
        // v2: Champions teams store stat points (0–32) instead of EVs.
        version: 2,
        migrate: (persisted) => {
          const state = persisted as { roster?: TeamSlot[] } | undefined;
          if (!state?.roster) return persisted as TeamState;
          return {
            ...state,
            roster: state.roster.map((slot) => normalizeSlotForMode(slot, gameMode)),
          } as TeamState;
        },
      },
    ),
  );
}

export const useChampionsTeamStore = createTeamStore("champions");
export const useSvTeamStore = createTeamStore("sv");

export function useTeamStore<T>(selector: (state: TeamState) => T): T {
  const gameMode = useGameMode();
  const fromChampions = useChampionsTeamStore(selector);
  const fromSv = useSvTeamStore(selector);
  return gameMode === "champions" ? fromChampions : fromSv;
}

export function useRosterSlot(index: number): TeamSlot {
  return useTeamStore((state) => state.roster[index]);
}
