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
  /**
   * Phone and tablet analysis sheet. Separate from `analyticsHidden` so opening
   * it on a phone never changes the desktop layout. Not persisted.
   */
  analysisSheetOpen: boolean;
  setAnalysisSheetOpen: (open: boolean) => void;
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
      analysisSheetOpen: false,

      setRosterView: (rosterView) => set({ rosterView }),
      setAnalysisSheetOpen: (analysisSheetOpen) => set({ analysisSheetOpen }),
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
          // At desktop width the column is back, so the phone sheet goes away.
          if (!shouldCollapse && state.analysisSheetOpen) {
            return state.analyticsAutoCollapsedByViewport
              ? { analysisSheetOpen: false, analyticsHidden: false, analyticsAutoCollapsedByViewport: false }
              : { analysisSheetOpen: false };
          }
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
