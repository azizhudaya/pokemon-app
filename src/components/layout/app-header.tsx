"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { useUiStore } from "@/store/ui-store";
import { useRegulationChoice } from "@/lib/regulation/use-regulation-data";
import { ENABLE_SV } from "@/lib/feature-flags";
import { useGameMode } from "@/store/game-mode-context";
import { Segmented } from "@/components/ui/segmented";
import { ThemeSwitch } from "./theme-switch";

function GameSwitch() {
  const isSv = usePathname()?.startsWith("/scarlet-violet") ?? false;
  return (
    <Segmented as="nav" aria-label="Game">
      <Link href="/champions" aria-current={isSv ? undefined : "page"}>
        Champions
      </Link>
      <Link href="/scarlet-violet" aria-current={isSv ? "page" : undefined}>
        Scarlet &amp; Violet
      </Link>
    </Segmented>
  );
}

/** Picks the Champions regulation set; tournaments still on an older one need it. */
function RegulationSwitch() {
  const { selectedId, options, select } = useRegulationChoice();
  if (options.length < 2) {
    const only = options[0];
    return only ? (
      <span
        title="Pokémon Champions regulation set"
        className="mono rounded-full border border-hairline-strong px-2 py-0.5 text-[11px] font-medium text-fg-dim"
      >
        {only.label}
      </span>
    ) : null;
  }
  return (
    <Segmented role="group" aria-label="Regulation set">
      {options.map((regulation) => (
        <button
          key={regulation.id}
          type="button"
          aria-pressed={regulation.id === selectedId}
          title={`Pokémon Champions ${regulation.label} (${regulation.startsOn} to ${regulation.endsOn})`}
          onClick={() => void select(regulation.id)}
        >
          {regulation.label.replace(/^Reg /, "")}
        </button>
      ))}
    </Segmented>
  );
}

export function AppHeader() {
  const champions = useGameMode() === "champions";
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
          {champions ? <RegulationSwitch /> : null}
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
