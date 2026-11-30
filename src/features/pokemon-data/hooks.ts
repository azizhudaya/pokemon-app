"use client";

/**
 * Pokémon data for the builder. Champions reads the bundled regulation dataset;
 * Scarlet & Violet asks PokéAPI.
 */
import { useMemo } from "react";
import { useQuery, useQueries } from "@tanstack/react-query";
import {
  fetchMove,
  fetchPokemonIndex,
  fetchPokemonSpecies,
} from "@/lib/pokeapi/client";
import { useRegulationData } from "@/lib/regulation/use-regulation-data";
import { useGameMode } from "@/store/game-mode-context";
import { SV_ITEMS } from "@/lib/game-mode/sv-items";
import type { GameItem } from "@/lib/game-mode/types";
import type { RegulationDex } from "@/lib/regulation";
import type {
  MoveInfo,
  PokemonIndexEntry,
  PokemonSpecies,
} from "@/types/pokemon";

/**
 * Subset of `UseQueryResult` surface needed by consumers. Returning a narrow
 * shape lets us synthesize entries for empty slots and bundled data without
 * fighting TanStack's generic types.
 */
export interface BatchQueryEntry<T> {
  data: T | undefined;
  isLoading: boolean;
  isError: boolean;
}

const EMPTY_ENTRY: BatchQueryEntry<never> = {
  data: undefined,
  isLoading: false,
  isError: false,
};

function useChampionsData() {
  const champions = useGameMode() === "champions";
  const regulation = useRegulationData();
  /** A lookup in the regulation dataset, shaped like a query result. */
  const read = <T,>(pick: (dex: RegulationDex) => T | undefined): BatchQueryEntry<T> => ({
    data: regulation.dex ? pick(regulation.dex) : undefined,
    isLoading: regulation.isLoading,
    isError: regulation.isError,
  });
  return { champions, regulation, read };
}

export function speciesQueryKey(id: number | null): readonly unknown[] {
  return ["pokemon-species", id] as const;
}

export function useSpecies(id: number | null): BatchQueryEntry<PokemonSpecies> {
  const { champions, read } = useChampionsData();
  const query = useQuery<PokemonSpecies>({
    queryKey: speciesQueryKey(id),
    queryFn: () => fetchPokemonSpecies(id as number),
    enabled: !champions && id !== null,
  });
  if (id === null) return EMPTY_ENTRY;
  return champions ? read((dex) => dex.pokemon.get(id)) : query;
}

/**
 * One result per input key (empty keys included). PokéAPI requests are
 * deduplicated so TanStack Query doesn't see two observers on one key, and a
 * repeated move (Protect on every slot) is fetched once.
 */
function useBatch<K extends string | number, T>(
  keys: readonly (K | null)[],
  source: {
    queryKey: (key: K) => readonly unknown[];
    fetch: (key: K) => Promise<T>;
    bundled: (dex: RegulationDex, key: K) => T | undefined;
  },
): BatchQueryEntry<T>[] {
  const { champions, read } = useChampionsData();
  // A stable primitive, so the memo re-runs only when the keys change, not on
  // every fresh `roster.map(...)` array.
  const joined = keys.join("|");
  const uniqueKeys = useMemo(
    () => Array.from(new Set(keys.filter((k): k is K => k !== null && k !== ""))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [joined],
  );

  const queries = useQueries({
    queries: (champions ? [] : uniqueKeys).map((key) => ({
      queryKey: source.queryKey(key),
      queryFn: () => source.fetch(key),
    })),
  });

  return keys.map((key) => {
    if (key === null || key === "") return EMPTY_ENTRY;
    if (champions) return read((dex) => source.bundled(dex, key));
    const query = queries[uniqueKeys.indexOf(key)];
    return {
      data: query?.data as T | undefined,
      isLoading: query?.isLoading ?? false,
      isError: query?.isError ?? false,
    };
  });
}

export function useRosterSpecies(
  ids: readonly (number | null)[],
): BatchQueryEntry<PokemonSpecies>[] {
  return useBatch<number, PokemonSpecies>(ids, {
    queryKey: speciesQueryKey,
    fetch: fetchPokemonSpecies,
    bundled: (dex, id) => dex.pokemon.get(id),
  });
}

export function useMoves(
  names: readonly (string | null)[],
): BatchQueryEntry<MoveInfo>[] {
  return useBatch<string, MoveInfo>(names, {
    queryKey: (name) => ["pokemon-move", name],
    fetch: fetchMove,
    bundled: (dex, name) => dex.moves.get(name),
  });
}

/** "Reg M-C" in Champions once loaded; `undefined` otherwise. */
export function useRegulationLabel(): string | undefined {
  const { champions, regulation } = useChampionsData();
  return champions ? regulation.dex?.info.label : undefined;
}

/** The held items this game offers. */
export function useGameItems(): readonly GameItem[] {
  const { champions, regulation } = useChampionsData();
  return useMemo(
    () =>
      champions
        ? (regulation.dex?.items.map(({ slug, name, category }) => ({
            id: slug,
            displayName: name,
            category,
          })) ?? [])
        : SV_ITEMS,
    [champions, regulation.dex],
  );
}

/** One row of the Pokémon picker. */
export interface PickerEntry {
  key: string;
  /** `speciesId` and `speciesName` as a team slot stores them. */
  id: number;
  name: string;
  displayName: string;
  dexNo: number;
  /** Set on a Mega row: picking it brings this stone and Mega Evolves. */
  megaStone?: string;
}

function regulationEntries(dex: RegulationDex): PickerEntry[] {
  return dex.species
    .filter((s) => !s.battleOnly)
    .flatMap((s) => {
      const base = { id: s.id, name: s.slug, dexNo: s.dexNo };
      return [
        { ...base, key: String(s.id), displayName: s.name },
        ...s.megas.map((mega) => ({
          ...base,
          key: `${s.id}:${mega.stone}`,
          displayName: mega.name,
          megaStone: mega.stone,
        })),
      ];
    });
}

const indexEntry = (entry: PokemonIndexEntry): PickerEntry => ({
  ...entry,
  key: String(entry.id),
  dexNo: entry.id,
});

/** Everything the Pokémon picker can offer in this game. */
export function usePickerEntries() {
  const { champions, regulation } = useChampionsData();
  const index = useQuery<PokemonIndexEntry[]>({
    queryKey: ["pokemon-index"],
    queryFn: fetchPokemonIndex,
    enabled: !champions,
  });
  const entries = useMemo(
    () =>
      champions
        ? regulation.dex
          ? regulationEntries(regulation.dex)
          : []
        : (index.data?.map(indexEntry) ?? []),
    [champions, regulation.dex, index.data],
  );
  const source = champions ? regulation : index;
  return { entries, isLoading: source.isLoading, isError: source.isError };
}
