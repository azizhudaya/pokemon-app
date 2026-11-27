"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { useUiStore } from "@/store/ui-store";

export function AppHeader() {
  const pathname = usePathname();
  const analyticsHidden = useUiStore((state) => state.analyticsHidden);
  const toggleAnalyticsHidden = useUiStore((state) => state.toggleAnalyticsHidden);

  const isSv = pathname?.startsWith("/scarlet-violet") ?? false;
  const isChampions = !isSv;

  const ToggleIcon = analyticsHidden ? PanelRightOpen : PanelRightClose;
  const toggleLabel = analyticsHidden ? "Show analysis" : "Hide analysis";

  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 md:px-6">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="size-2 rounded-full bg-fill" />
          <span className="text-body font-semibold tracking-snug text-fg">VGC Analyzer</span>
        </div>

        <nav aria-label="Game" className="seg">
          <Link href="/champions" aria-current={isChampions ? "page" : undefined}>
            Champions
          </Link>
          <Link href="/scarlet-violet" aria-current={isSv ? "page" : undefined}>
            Scarlet &amp; Violet
          </Link>
        </nav>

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
    </header>
  );
}
