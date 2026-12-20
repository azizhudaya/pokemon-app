"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { useUiStore } from "@/store/ui-store";
import { useRegulationData } from "@/lib/regulation/use-regulation-data";
import { ENABLE_SV } from "@/lib/feature-flags";
import { ThemeSwitch } from "./theme-switch";

function GameSwitch() {
  const isSv = usePathname()?.startsWith("/scarlet-violet") ?? false;
  return (
    <nav aria-label="Game" className="seg">
      <Link href="/champions" aria-current={isSv ? undefined : "page"}>
        Champions
      </Link>
      <Link href="/scarlet-violet" aria-current={isSv ? "page" : undefined}>
        Scarlet &amp; Violet
      </Link>
    </nav>
  );
}

export function AppHeader() {
  const regulation = useRegulationData().dex?.info.label;
  const analyticsHidden = useUiStore((state) => state.analyticsHidden);
  const toggleAnalyticsHidden = useUiStore((state) => state.toggleAnalyticsHidden);

  const ToggleIcon = analyticsHidden ? PanelRightOpen : PanelRightClose;
  const toggleLabel = analyticsHidden ? "Show analysis" : "Hide analysis";

  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 md:px-6">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="size-2 rounded-full bg-fill" />
          <span className="text-body font-semibold tracking-snug text-fg">VGC Analyzer</span>
          {regulation ? (
            <span
              title="Pokémon Champions regulation set"
              className="mono rounded-full border border-hairline-strong px-2 py-0.5 text-[11px] font-medium text-fg-dim"
            >
              {regulation}
            </span>
          ) : null}
        </div>

        {ENABLE_SV ? <GameSwitch /> : null}

        <div className="flex items-center gap-2">
          <ThemeSwitch />
          <button
            type="button"
            onClick={toggleAnalyticsHidden}
            aria-pressed={!analyticsHidden}
            aria-label={toggleLabel}
            title={toggleLabel}
            className="hidden size-9 items-center justify-center rounded-full border border-hairline text-fg-dim transition-colors hover:border-fg hover:text-fg lg:inline-flex"
          >
            <ToggleIcon size={16} strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </header>
  );
}
