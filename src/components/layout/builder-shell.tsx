"use client";

import { useRef } from "react";
import { AppHeader } from "./app-header";
import { EditorLayer } from "@/features/team-builder/edit-screen";
import { ClientOnly } from "@/components/ui/client-only";
import { TeamBuilder } from "@/features/team-builder/team-builder";
import { AnalyticsColumn } from "@/features/analytics/analytics-column";
import { GameModeProvider } from "@/store/game-mode-context";
import { ResponsiveCollapseWatcher } from "./responsive-collapse-watcher";
import { MobileAnalysis } from "@/features/analytics/mobile-analysis";
import { useUiStore } from "@/store/ui-store";
import { SharedTeamBanner } from "@/features/share/shared-team-banner";
import type { GameMode } from "@/types/team";

function PageSkeleton() {
  return (
    <div className="flex min-h-[480px] items-center justify-center">
      <span className="text-body text-fg-muted">Loading your team…</span>
    </div>
  );
}

interface BuilderShellProps {
  gameMode: GameMode;
}

export function BuilderShell({ gameMode }: BuilderShellProps) {
  const analyticsHidden = useUiStore((state) => state.analyticsHidden);
  /** The team page; the editor slides over it and shifts it aside. */
  const pageRef = useRef<HTMLDivElement>(null);

  const mainGridClass = analyticsHidden
    ? "flex-1 max-w-[1600px] w-full mx-auto px-4 md:px-6 py-6 lg:py-4 grid grid-cols-1 gap-6"
    : "flex-1 max-w-[1600px] w-full mx-auto px-4 md:px-6 py-6 lg:py-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-6";

  return (
    <GameModeProvider mode={gameMode}>
      <ResponsiveCollapseWatcher />
      {/* Bottom room so the phone analysis bar never covers the footer. */}
      <div ref={pageRef} className="min-h-screen flex flex-col pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0">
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
              <aside className="hidden min-w-0 lg:block">
                <AnalyticsColumn />
              </aside>
            )}
            <MobileAnalysis />
          </ClientOnly>
        </main>
        <footer className="border-t border-hairline py-6">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 px-4 text-caption text-fg-muted md:px-6">
            <span>
              Your team is saved in this browser. Pokémon data and sprites come from{" "}
              {gameMode === "champions" ? "Pokémon Showdown and PokéAPI" : "PokéAPI"}.
            </span>
            <span>
              Type icons by{" "}
              <a
                href="https://github.com/partywhale/pokemon-type-icons"
                className="underline decoration-hairline-strong underline-offset-2 hover:text-accent"
              >
                partywhale
              </a>
              {" "}(MIT)
            </span>
          </div>
        </footer>
      </div>
      {/* Outside the page, so the page's slide doesn't carry the editor with it. */}
      <ClientOnly fallback={null}>
        <EditorLayer underlayRef={pageRef} />
      </ClientOnly>
    </GameModeProvider>
  );
}
