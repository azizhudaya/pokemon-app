"use client";

import { AppHeader } from "./app-header";
import { ClientOnly } from "@/components/ui/client-only";
import { TeamBuilder } from "@/features/team-builder/team-builder";
import { AnalyticsColumn } from "@/features/analytics/analytics-column";
import { GameModeProvider } from "@/store/game-mode-context";
import { ResponsiveCollapseWatcher } from "./responsive-collapse-watcher";
import { useUiStore } from "@/store/ui-store";
import { SharedTeamBanner } from "@/features/share/shared-team-banner";
import type { GameMode } from "@/types/team";

function PageSkeleton() {
  return (
    <div className="flex flex-col gap-3 min-h-[480px] justify-center items-center">
      <span className="label mono text-fg-muted cursor-blink">
        BOOTING VGC TERMINAL
      </span>
    </div>
  );
}

interface BuilderShellProps {
  gameMode: GameMode;
}

export function BuilderShell({ gameMode }: BuilderShellProps) {
  const analyticsHidden = useUiStore((state) => state.analyticsHidden);

  const mainGridClass = analyticsHidden
    ? "flex-1 max-w-[1600px] w-full mx-auto px-4 md:px-6 py-6 grid grid-cols-1 gap-6"
    : "flex-1 max-w-[1600px] w-full mx-auto px-4 md:px-6 py-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-6";

  return (
    <GameModeProvider mode={gameMode}>
      <ResponsiveCollapseWatcher />
      <div className="min-h-screen flex flex-col">
        <AppHeader />
        <main className={mainGridClass}>
          <ClientOnly
            fallback={
              <div className="lg:col-span-2">
                <PageSkeleton />
              </div>
            }
          >
            <SharedTeamBanner />
            <div className="min-w-0">
              <TeamBuilder />
            </div>
            {analyticsHidden ? null : (
              <aside className="min-w-0">
                <AnalyticsColumn />
              </aside>
            )}
          </ClientOnly>
        </main>
        <footer className="border-t border-hairline py-4">
          <div className="max-w-[1600px] mx-auto px-6 flex items-center justify-between">
            <span className="label mono text-fg-muted">
              STATIC · CLIENT-SIDE · POKÉAPI CACHED VIA INDEXEDDB
            </span>
          </div>
        </footer>
      </div>
    </GameModeProvider>
  );
}
