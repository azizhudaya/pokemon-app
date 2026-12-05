"use client";

import { useEffect } from "react";
import { create } from "zustand";
import {
  findRegulation,
  getActiveRegulation,
  loadRegulation,
  selectableRegulations,
  type LoadableRegulation,
  type RegulationDex,
} from "./index";

/** `?reg=m-c` opens the builder on that regulation (share links carry it). */
export const REGULATION_PARAM = "reg";
const STORAGE_KEY = "vgc-analyzer:regulation";

/**
 * A pick is remembered together with the default it was made against, so a
 * new regulation going live becomes the default again for everyone.
 */
export interface StoredChoice {
  id: string;
  defaultId: string;
}

/**
 * Holds the chosen regulation and its loaded dataset. The dataset isn't cached
 * in IndexedDB like PokéAPI responses: it ships with the app, so a new release
 * must replace it.
 */
const useRegulationStore = create<{
  /** What the player picked; `dex` catches up once that dataset loads. */
  selectedId: string | null;
  dex: RegulationDex | null;
  failed: boolean;
}>(() => ({ selectedId: null, dex: null, failed: false }));

let pending: Promise<void> | null = null;

function readStoredChoice(): StoredChoice | null {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return typeof value?.id === "string" && typeof value?.defaultId === "string" ? value : null;
  } catch {
    return null;
  }
}

function writeStoredChoice(choice: StoredChoice | null): void {
  try {
    if (choice) localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private mode or blocked storage: the pick just lasts for this visit.
  }
}

/** The URL's regulation, then the remembered pick, then today's regulation. */
export function initialRegulation(
  search: string = typeof window === "undefined" ? "" : window.location.search,
  stored: StoredChoice | null = readStoredChoice(),
  now: Date = new Date(),
): LoadableRegulation {
  const fallback = getActiveRegulation(now);
  const fromUrl = findRegulation(new URLSearchParams(search).get(REGULATION_PARAM));
  if (fromUrl) return fromUrl;
  if (stored && stored.defaultId === fallback.id) return findRegulation(stored.id) ?? fallback;
  return fallback;
}

function load(regulation: LoadableRegulation): Promise<void> {
  useRegulationStore.setState({ selectedId: regulation.id, failed: false });
  const request = loadRegulation(regulation).then(
    (dex) => {
      // A later pick wins over a slower, earlier load.
      if (useRegulationStore.getState().selectedId === dex.info.id) {
        useRegulationStore.setState({ dex, failed: false });
      }
    },
    () => {
      // Let the next component that mounts try again.
      pending = null;
      useRegulationStore.setState({ failed: true });
    },
  );
  pending = request;
  return request;
}

function loadInitialRegulation(): Promise<void> {
  return pending ?? load(initialRegulation());
}

/** Keeps the address bar shareable: `?reg=` only when it isn't today's default. */
function syncUrl(id: string): void {
  const url = new URL(window.location.href);
  if (id === getActiveRegulation().id) url.searchParams.delete(REGULATION_PARAM);
  else url.searchParams.set(REGULATION_PARAM, id);
  window.history.replaceState(window.history.state, "", url);
}

/** Switches the builder to another regulation and remembers the pick. */
export function selectRegulation(id: string): Promise<void> {
  const regulation = findRegulation(id);
  if (!regulation || useRegulationStore.getState().selectedId === id) return Promise.resolve();
  const defaultId = getActiveRegulation().id;
  writeStoredChoice(id === defaultId ? null : { id, defaultId });
  syncUrl(id);
  return load(regulation);
}

export function setRegulationDex(dex: RegulationDex | null): void {
  pending = null;
  useRegulationStore.setState({ dex, selectedId: dex?.info.id ?? null, failed: false });
}

/** For code outside React; `null` until the dataset has loaded. */
export function getLoadedRegulation(): RegulationDex | null {
  return useRegulationStore.getState().dex;
}

/** The chosen regulation's data, loading it on first use. */
export function useRegulationData() {
  const dex = useRegulationStore((state) => state.dex);
  const failed = useRegulationStore((state) => state.failed);

  useEffect(() => {
    if (!getLoadedRegulation()) void loadInitialRegulation();
  }, []);

  return { dex: dex ?? undefined, isLoading: !dex && !failed, isError: failed };
}

let firstPick: string | null = null;

/**
 * Which regulation's team sheet to show. It follows the loaded data rather
 * than the pick, so a team is never checked against another regulation's rules
 * while a switch is loading.
 */
export function useTeamSheetId(): string {
  const loaded = useRegulationStore((state) => state.dex?.info.id);
  const selected = useRegulationStore((state) => state.selectedId);
  return loaded ?? selected ?? (firstPick ??= initialRegulation().id);
}

/** The regulations a player can pick between, and which one is picked. */
export function useRegulationChoice() {
  const selectedId = useRegulationStore((state) => state.selectedId);
  return { selectedId, options: selectableRegulations(), select: selectRegulation };
}
