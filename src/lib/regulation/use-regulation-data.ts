"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { getActiveRegulation, loadRegulation, type RegulationDex } from "./index";

/**
 * Holds the one loaded regulation dataset. It isn't cached in IndexedDB like
 * PokéAPI responses: it ships with the app, so a new release must replace it.
 */
const useRegulationStore = create<{ dex: RegulationDex | null; failed: boolean }>(() => ({
  dex: null,
  failed: false,
}));

let pending: Promise<void> | null = null;

function loadActiveRegulation(): Promise<void> {
  pending ??= loadRegulation(getActiveRegulation()).then(
    (dex) => useRegulationStore.setState({ dex, failed: false }),
    () => {
      // Let the next component that mounts try again.
      pending = null;
      useRegulationStore.setState({ failed: true });
    },
  );
  return pending;
}

export function setRegulationDex(dex: RegulationDex | null): void {
  pending = null;
  useRegulationStore.setState({ dex, failed: false });
}

/** For code outside React; `null` until the dataset has loaded. */
export function getLoadedRegulation(): RegulationDex | null {
  return useRegulationStore.getState().dex;
}

/** The active regulation's data, loading it on first use. */
export function useRegulationData() {
  const dex = useRegulationStore((state) => state.dex);
  const failed = useRegulationStore((state) => state.failed);

  useEffect(() => {
    if (!getLoadedRegulation()) void loadActiveRegulation();
  }, []);

  return { dex: dex ?? undefined, isLoading: !dex && !failed, isError: failed };
}
