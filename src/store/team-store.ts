"use client";

import { create, useStore } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import type { PokemonType } from "@/types/pokemon";
import type { EVPresetId, EVSpread, GameMode, Nature, TeamSlot } from "@/types/team";
import { useGameMode } from "./game-mode-context";
import { useTeamSheetId } from "@/lib/regulation/use-regulation-data";
import { normalizeSlotForMode } from "@/lib/stat-system";
import { isCompatible } from "@/lib/game-mode/mega-evolution-map";

export const TEAM_SIZE = 6;
export const MOVE_SLOTS = 4;

interface SpeciesRef {
  id: number;
  name: string;
}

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
    moves: Array<string | null>(MOVE_SLOTS).fill(null),
    nature: "Hardy",
    evPresetId: "custom",
    evs: EMPTY_EVS,
    level: 50,
    megaEvolved: false,
  };
}

/** A slot's chosen moves, in slot order. */
export function pickedMoves(slot: TeamSlot): string[] {
  return slot.moves.filter((move): move is string => Boolean(move));
}

function createEmptyRoster(): TeamSlot[] {
  return Array.from({ length: TEAM_SIZE }, () => createEmptySlot());
}

export interface TeamState {
  roster: TeamSlot[];
  setSpecies: (index: number, payload: SpeciesRef | null) => void;
  /** A fresh slot for this species, already Mega Evolved with its stone. */
  setSpeciesAsMega: (index: number, species: SpeciesRef, stone: string) => void;
  setAbility: (index: number, ability: string | null) => void;
  /** Ends Mega Evolution unless the new item still Mega Evolves this species. */
  setItem: (index: number, item: string | null) => void;
  setTeraType: (index: number, teraType: PokemonType | null) => void;
  /** Mega Evolves with the stone the slot already holds. */
  megaEvolve: (index: number) => void;
  /** Back to the base form; the stone stays held. */
  revertMega: (index: number) => void;
  setMove: (slotIndex: number, moveIndex: number, move: string | null) => void;
  /** Replaces the moveset; empty places are filled with `null`. */
  setMoves: (index: number, moves: readonly string[]) => void;
  setNature: (index: number, nature: Nature) => void;
  setEVPreset: (index: number, preset: { id: EVPresetId; nature: Nature; evs: EVSpread }) => void;
  /** Hand-tuned EVs (Scarlet & Violet) or stat points (Champions). */
  setStatPoints: (index: number, evs: EVSpread) => void;
  clearSlot: (index: number) => void;
  clearTeam: () => void;
  loadTeam: (roster: TeamSlot[]) => void;
}

const newSlotFor = ({ id, name }: SpeciesRef): TeamSlot => ({
  ...createEmptySlot(),
  speciesId: id,
  speciesName: name,
});

/** Where every Champions team lived before each regulation got its own sheet. */
export const LEGACY_CHAMPIONS_KEY = "vgc-analyzer:team:champions";

/**
 * localStorage, except that a regulation sheet saved for the first time starts
 * from the one Champions team players had before sheets were split. That team
 * stays where it was, so going back to an older release loses nothing.
 */
const seededFromLegacy: StateStorage = {
  getItem: (name) => localStorage.getItem(name) ?? localStorage.getItem(LEGACY_CHAMPIONS_KEY),
  setItem: (name, value) => localStorage.setItem(name, value),
  removeItem: (name) => localStorage.removeItem(name),
};

type TeamStore = ReturnType<typeof createTeamStore>;

function createTeamStore(gameMode: GameMode, sheet?: string) {
  return create<TeamState>()(
    persist(
      (set) => {
        /** Changes one slot, leaving the others as they are. */
        const update = (index: number, change: (slot: TeamSlot) => Partial<TeamSlot>) =>
          set((state) => ({
            roster: state.roster.map((slot, i) => (i === index ? { ...slot, ...change(slot) } : slot)),
          }));

        return {
          roster: createEmptyRoster(),

          setSpecies: (index, payload) =>
            update(index, () => (payload === null ? createEmptySlot() : newSlotFor(payload))),

          setSpeciesAsMega: (index, species, stone) =>
            update(index, () => ({ ...newSlotFor(species), item: stone, megaEvolved: true })),

          setAbility: (index, ability) => update(index, () => ({ ability })),

          setItem: (index, item) =>
            update(index, (slot) => ({
              item,
              megaEvolved: Boolean(
                slot.megaEvolved &&
                  item &&
                  slot.speciesId !== null &&
                  isCompatible(item, slot.speciesId),
              ),
            })),

          setTeraType: (index, teraType) => update(index, () => ({ teraType })),

          megaEvolve: (index) => update(index, () => ({ megaEvolved: true })),

          revertMega: (index) => update(index, () => ({ megaEvolved: false })),

          setMove: (slotIndex, moveIndex, move) =>
            update(slotIndex, (slot) => ({
              moves: slot.moves.map((current, i) => (i === moveIndex ? move : current)),
            })),

          setMoves: (index, moves) =>
            update(index, () => ({
              moves: Array.from({ length: MOVE_SLOTS }, (_, i) => moves[i] ?? null),
            })),

          setNature: (index, nature) => update(index, () => ({ nature, evPresetId: "custom" })),

          setEVPreset: (index, preset) =>
            update(index, () => ({ evPresetId: preset.id, nature: preset.nature, evs: preset.evs })),

          setStatPoints: (index, evs) => update(index, () => ({ evPresetId: "custom", evs })),

          clearSlot: (index) => update(index, () => createEmptySlot()),

          clearTeam: () => set({ roster: createEmptyRoster() }),

          loadTeam: (roster) => {
            const normalized = roster.map((slot) => normalizeSlotForMode(slot, gameMode));
            while (normalized.length < TEAM_SIZE) normalized.push(createEmptySlot());
            set({ roster: normalized.slice(0, TEAM_SIZE) });
          },
        };
      },
      {
        name: sheet ? `vgc-analyzer:team:${gameMode}:${sheet}` : `vgc-analyzer:team:${gameMode}`,
        storage: createJSONStorage(() => (sheet ? seededFromLegacy : localStorage)),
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

export const useSvTeamStore = createTeamStore("sv");

const championsSheets = new Map<string, TeamStore>();

/** The Champions team sheet for one regulation; each regulation keeps its own team. */
export function championsTeamStore(regulationId: string): TeamStore {
  let store = championsSheets.get(regulationId);
  if (!store) {
    store = createTeamStore("champions", regulationId);
    championsSheets.set(regulationId, store);
  }
  return store;
}

/** The team being edited: the Scarlet & Violet team, or the chosen regulation's sheet. */
export function useTeamStore<T>(selector: (state: TeamState) => T): T {
  const gameMode = useGameMode();
  const sheet = useTeamSheetId();
  return useStore(gameMode === "champions" ? championsTeamStore(sheet) : useSvTeamStore, selector);
}

export function useRosterSlot(index: number): TeamSlot {
  return useTeamStore((state) => state.roster[index]);
}
