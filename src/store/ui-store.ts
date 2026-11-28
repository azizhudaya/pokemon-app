"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type RosterView = "moves" | "stats";

interface UiState {
  analyticsHidden: boolean;
  /** Which face the six team cards show. */
  rosterView: RosterView;
  /** Slot open in the editor; null shows the whole team. Not persisted. */
  editingSlot: number | null;
  setRosterView: (view: RosterView) => void;
  setEditingSlot: (slot: number | null) => void;
  analyticsAutoCollapsedByViewport: boolean;
  toggleAnalyticsHidden: () => void;
  setAnalyticsHidden: (hidden: boolean) => void;
  applyResponsiveCollapse: (shouldCollapse: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      analyticsHidden: false,
      analyticsAutoCollapsedByViewport: false,
      rosterView: "moves",
      editingSlot: null,

      setRosterView: (rosterView) => set({ rosterView }),
      setEditingSlot: (editingSlot) => set({ editingSlot }),

      toggleAnalyticsHidden: () =>
        set((state) => ({
          analyticsHidden: !state.analyticsHidden,
          analyticsAutoCollapsedByViewport: false,
        })),

      setAnalyticsHidden: (hidden) =>
        set({ analyticsHidden: hidden, analyticsAutoCollapsedByViewport: false }),

      applyResponsiveCollapse: (shouldCollapse) =>
        set((state) => {
          if (shouldCollapse && !state.analyticsHidden) {
            return { analyticsHidden: true, analyticsAutoCollapsedByViewport: true };
          }
          if (!shouldCollapse && state.analyticsAutoCollapsedByViewport) {
            return { analyticsHidden: false, analyticsAutoCollapsedByViewport: false };
          }
          return {};
        }),
    }),
    {
      name: "vgc-analyzer:ui",
      storage: createJSONStorage(() => localStorage),
      version: 2,
      // The open editor is per visit; only layout preferences persist.
      partialize: (state) => ({
        analyticsHidden: state.analyticsHidden,
        analyticsAutoCollapsedByViewport: state.analyticsAutoCollapsedByViewport,
        rosterView: state.rosterView,
      }),
    },
  ),
);
