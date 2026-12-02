"use client";

/** Phone presentation of a modal: a sheet that slides up from the bottom. */
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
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

/** Pull past this many pixels, or flick down, and the sheet closes. */
const CLOSE_DISTANCE = 96;
const CLOSE_VELOCITY = 0.6; // px per ms
/** Below this a press counts as a tap, not a drag. */
const TAP_SLOP = 6;

/**
 * Drag the top of the sheet down to close it. Returns the live offset and the
 * pointer handlers for the drag area; `wasDrag()` lets a click tell a tap apart.
 */
function useDragToClose(onClose: () => void) {
  const start = useRef<{ y: number; t: number } | null>(null);
  const moved = useRef(0);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);

  const end = (clientY: number, timeStamp: number, cancel = false) => {
    if (!start.current) return;
    const dy = clientY - start.current.y;
    const velocity = dy / Math.max(1, timeStamp - start.current.t);
    start.current = null;
    setDragging(false);
    if (!cancel && (dy > CLOSE_DISTANCE || (dy > TAP_SLOP && velocity > CLOSE_VELOCITY))) onClose();
    else setOffset(0);
  };

  const handlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      start.current = { y: event.clientY, t: event.timeStamp };
      moved.current = 0;
      setDragging(true);
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!start.current) return;
      const dy = event.clientY - start.current.y;
      moved.current = Math.max(moved.current, Math.abs(dy));
      setOffset(Math.max(0, dy));
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => end(event.clientY, event.timeStamp),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => end(event.clientY, event.timeStamp, true),
  };

  return { offset, dragging, handlers, wasDrag: () => moved.current > TAP_SLOP };
}

interface BottomSheetProps {
  /** Accessible name of the dialog. */
  label: string;
  /** Visible title; may carry more than the label, such as a count. */
  heading: ReactNode;
  onClose: () => void;
  /**
   * Content, or a function given `close`, which slides the sheet away before
   * `onClose` runs. Use it when picking something inside should close the sheet.
   */
  children: ReactNode | ((close: () => void) => ReactNode);
  testId?: string;
  /** "tall": 85% of the visible height. "fit": as tall as the content, up to that. */
  size?: "tall" | "fit";
}

/** Slide in and out, in ms. Matches the transition below. */
const SLIDE_MS = 280;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

/**
 * A drawer: it slides up on open and back down on close. Drag the handle down
 * to close, or tap it (the single-pointer way to do the same, WCAG 2.5.7);
 * the backdrop and Escape close it too. There is no Done button.
 *
 * Mount it only while open: a dialog left in the DOM keeps other Escape
 * handlers from acting and leaves hidden content reachable by focus.
 */
export function BottomSheet({ label, heading, onClose, children, testId, size = "tall" }: BottomSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const box = useVisibleSheetBox();
  // "enter": parked below the screen for one frame so the slide-in can run.
  // With reduced motion it starts open and never slides.
  const [phase, setPhase] = useState<"enter" | "open" | "closing">(() =>
    prefersReducedMotion() ? "open" : "enter",
  );
  // Closing only starts the slide; onClose runs once it has finished (below).
  const requestClose = useCallback(() => setPhase("closing"), []);
  const drag = useDragToClose(requestClose);

  // Latest onClose, so a parent re-render during the slide doesn't restart the timer.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (phase !== "closing") return;
    const timer = setTimeout(() => onCloseRef.current(), prefersReducedMotion() ? 0 : SLIDE_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  useScrollLock();
  useModalDialog(panelRef, requestClose);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    // Two frames: the first paints the parked position, the second slides.
    let second = 0;
    const first = requestAnimationFrame(() => {
      // Only from "enter": a close requested before this frame must win.
      second = requestAnimationFrame(() => setPhase((current) => (current === "enter" ? "open" : current)));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);

  const shown = phase === "open";
  const transform = shown ? `translateY(${drag.offset}px)` : "translateY(100%)";
  const transition = drag.dragging ? "none" : `transform ${SLIDE_MS}ms var(--ease-apple)`;
  const sizing = size === "fit" ? { maxHeight: box.height, bottom: box.bottom } : box;

  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-50" onClick={requestClose}>
      <div
        aria-hidden
        className="absolute inset-0 bg-fg/25 transition-opacity duration-[280ms]"
        style={{ opacity: shown ? 1 : 0 }}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        data-testid={testId}
        data-phase={phase}
        style={{ ...sizing, transform, transition }}
        onClick={(event) => event.stopPropagation()}
        className="absolute inset-x-0 mx-auto flex w-full max-w-[640px] flex-col overflow-hidden rounded-t-[20px] bg-panel pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_32px_rgba(0,0,0,0.12)] outline-none will-change-transform"
      >
        {/* The drag area: handle and title. touch-none keeps the page from scrolling instead. */}
        <div className="shrink-0 cursor-grab touch-none select-none active:cursor-grabbing" {...drag.handlers}>
          <button
            type="button"
            aria-label={`Close ${label.toLowerCase()}`}
            onClick={() => {
              if (!drag.wasDrag()) requestClose();
            }}
            className="flex h-6 w-full cursor-grab items-center justify-center"
          >
            <span aria-hidden className="h-1 w-9 rounded-full bg-hairline-strong" />
          </button>
          <header className="flex h-10 items-center px-4">
            <h2 className="label-strong">{heading}</h2>
          </header>
        </div>
        {typeof children === "function" ? children(requestClose) : children}
      </div>
    </div>
  );
}
