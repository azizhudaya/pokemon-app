"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ChevronUp } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useMediaQuery } from "@/components/ui/hooks/use-media-query";
import { useUiStore } from "@/store/ui-store";
import { POKEMON_TYPES } from "@/types/pokemon";
import { AnalyticsPanels } from "./analytics-column";
import { useTeamAnalytics, type TeamAnalytics } from "./use-team-analytics";

/** Matches the desktop column's breakpoint (Tailwind `lg`). */
const DESKTOP = "(min-width: 1024px)";

const NON_TEXT_INPUTS = ["button", "checkbox", "radio", "range", "submit", "reset"];

/** Text fields and comboboxes bring up the on-screen keyboard. */
function isTyping(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el instanceof HTMLInputElement) return !NON_TEXT_INPUTS.includes(el.type);
  return (
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement ||
    el.getAttribute("role") === "combobox" ||
    el.isContentEditable
  );
}

/** True while a text field has focus, so the bar can step aside for the keyboard. */
function useTyping(): boolean {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    // focusout fires before the next element is focused; read it a tick later.
    const update = () => setTimeout(() => setTyping(isTyping(document.activeElement)), 0);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
    };
  }, []);
  return typing;
}

/** Pull the bar up this far and the sheet opens; a plain tap opens it too. */
const OPEN_DISTANCE = 24;

function useDragUpToOpen(onOpen: () => void) {
  const startY = useRef<number | null>(null);
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      startY.current = event.clientY;
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (startY.current === null || startY.current - event.clientY < OPEN_DISTANCE) return;
      startY.current = null;
      onOpen();
    },
    onPointerUp: () => {
      startY.current = null;
    },
    onPointerCancel: () => {
      startY.current = null;
    },
  };
}

function summarise({ alerts, movesCoverage, pendingMoves }: TeamAnalytics) {
  const total = POKEMON_TYPES.length;
  const covered = total - movesCoverage.gaps.length;
  // "None" means no type hits three or more, not that the team is safe.
  const weakness =
    alerts.length === 0
      ? { short: "No shared weakness", spoken: "no shared weakness" }
      : {
          short: `${alerts.length} to watch`,
          spoken: `${alerts.length} shared weakness${alerts.length > 1 ? "es" : ""}`,
        };
  const coverage =
    pendingMoves > 0
      ? { short: "…", spoken: "coverage loading" }
      : movesCoverage.totalOffensiveMoves === 0
        ? { short: "—", spoken: "no attacking moves yet" }
        : { short: `${covered}/${total}`, spoken: `${covered} of ${total} types covered` };
  return { weakness, coverage, alerting: alerts.length > 0 };
}

/**
 * Below the desktop breakpoint the analysis column is gone, so a bar pinned to
 * the bottom sums it up and opens the full panels in a sheet.
 */
export function MobileAnalysis() {
  const desktop = useMediaQuery(DESKTOP);
  if (desktop) return null;
  return <MobileAnalysisBar />;
}

function MobileAnalysisBar() {
  // One analytics pass feeds both the bar and the sheet.
  const analytics = useTeamAnalytics();
  const open = useUiStore((state) => state.analysisSheetOpen);
  const setOpen = useUiStore((state) => state.setAnalysisSheetOpen);
  const typing = useTyping();
  const openDrag = useDragUpToOpen(() => setOpen(true));

  if (analytics.filledSlotCount === 0) return null;
  const { weakness, coverage, alerting } = summarise(analytics);

  return (
    <>
      {/* Stays mounted while the sheet is open so focus can return to it. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        {...openDrag}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Open analysis, ${weakness.spoken}, ${coverage.spoken}`}
        hidden={typing && !open}
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-10 touch-none mx-auto flex h-11 max-w-[640px] cursor-pointer items-center gap-2 rounded-full border border-hairline bg-bar pl-4 pr-3 text-left text-[13px] text-on-bar shadow-[0_4px_16px_rgba(0,0,0,0.12)]"
      >
        <span className="shrink-0 font-semibold">Analysis</span>
        <span
          className={`min-w-0 truncate rounded-full px-2 py-0.5 text-[12px] font-medium ${
            alerting ? "bg-alert text-white" : "bg-on-bar/10 text-on-bar"
          }`}
        >
          {weakness.short}
        </span>
        <span className="shrink-0 whitespace-nowrap text-on-bar/60">
          <span className="mono">{coverage.short}</span> coverage
        </span>
        <ChevronUp aria-hidden size={16} strokeWidth={2} className="ml-auto shrink-0" />
      </button>

      {open ? (
        <BottomSheet
          label="Analysis"
          heading="Analysis"
          testId="analysis-sheet"
          onClose={() => setOpen(false)}
        >
          {/* Focusable so the panels can be scrolled with the keyboard. */}
          <div
            tabIndex={0}
            aria-label="Analysis panels"
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-1 outline-none"
          >
            <AnalyticsPanels analytics={analytics} />
          </div>
        </BottomSheet>
      ) : null}
    </>
  );
}
