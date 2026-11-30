"use client";

/** Phone presentation of the picker: a modal bottom sheet. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useModalDialog } from "@/components/ui/hooks/use-modal-dialog";

/** Share of the visible height the sheet takes. */
const SHEET_SHARE = 0.85;

/**
 * Height and bottom offset that keep the sheet inside what's visible, so the
 * on-screen keyboard doesn't cover it.
 */
function useVisibleSheetBox() {
  const [box, setBox] = useState<{ height: number | string; bottom: number }>({
    height: `${SHEET_SHARE * 100}vh`,
    bottom: 0,
  });
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const measure = () =>
      setBox({
        height: Math.round(viewport.height * SHEET_SHARE),
        bottom: Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop),
      });
    measure();
    viewport.addEventListener("resize", measure);
    viewport.addEventListener("scroll", measure);
    return () => {
      viewport.removeEventListener("resize", measure);
      viewport.removeEventListener("scroll", measure);
    };
  }, []);
  return box;
}

function useScrollLock() {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);
}

interface MoveSheetProps {
  /** "2/4", shown next to the title. */
  count: string;
  onClose: () => void;
  children: ReactNode;
}

export function MoveSheet({ count, onClose, children }: MoveSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const box = useVisibleSheetBox();
  useScrollLock();
  useModalDialog(panelRef, onClose);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Moves"
      className="fixed inset-0 z-50 bg-fg/25"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        data-testid="move-sheet"
        style={box}
        onClick={(event) => event.stopPropagation()}
        className="absolute inset-x-0 flex flex-col overflow-hidden rounded-t-[20px] bg-panel outline-none animate-slide-up"
      >
        <span aria-hidden className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-hairline-strong" />
        <header className="flex shrink-0 items-center justify-between px-4">
          <h2 className="label-strong">
            Moves <span className="mono text-[13px] font-medium text-fg-muted">{count}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="h-11 cursor-pointer px-2 text-sm font-semibold text-accent"
          >
            Done
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
