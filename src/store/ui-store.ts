"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface UiState {
  analyticsHidden: boolean;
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
    },
  ),
);
