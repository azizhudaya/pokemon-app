"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { ChevronLeft } from "lucide-react";
import { useTeamStore } from "@/store/team-store";
import { useUiStore } from "@/store/ui-store";
import { SlotPicker } from "./slot-picker";
import { TeamActionsMenu } from "./team-actions-menu";
import { RosterSlot } from "./roster-slot";
import { useSlotDetails } from "./use-slot-details";

/**
 * One Pokémon's editor, pushed over the team like a page in an iOS app: it
 * slides in from the right while the team slides a little to the left, and
 * Back (the button, Escape, the browser's back, or a swipe from the left
 * edge) slides it away again. Changes save as they're made, so there is no
 * Done or Cancel.
 */

/** History entry the editor adds, so the browser's back closes it. */
const HISTORY_KEY = "vgcEditor";

/** Slide duration in ms, and the curve iOS uses for a push. */
const SLIDE_MS = 380;
const SLIDE_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
/** How far the team moves left behind the editor, as a share of its width. */
const UNDERLAY_SHIFT = 0.28;
/** How dark the team gets behind the editor. */
const DIM = 0.14;
/** Swipe: past this share of the width, or flicked faster than this, closes. */
const CLOSE_SHARE = 0.35;
const CLOSE_VELOCITY = 0.5; // px per ms
const TAP_SLOP = 8;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

const editorInHistory = () =>
  typeof window !== "undefined" && Boolean((window.history.state as Record<string, unknown> | null)?.[HISTORY_KEY]);

/**
 * Safari (and every iOS browser) already animates its own back swipe, so a
 * back that comes from the browser there closes without our slide on top.
 */
function browserAnimatesBack() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const safari = /Safari\//.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox|Android/.test(ua);
  const standalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return (ios || safari) && !standalone;
}

/** Opens a slot's editor and adds a history entry for it. */
export function openEditor(index: number) {
  if (!editorInHistory()) window.history.pushState({ [HISTORY_KEY]: true }, "");
  useUiStore.getState().setEditingSlot(index);
}

/** Mounts the editor while a slot is open. Lives outside the page it covers. */
export function EditorLayer({ underlayRef }: { underlayRef: RefObject<HTMLElement | null> }) {
  const editingSlot = useUiStore((state) => state.editingSlot);
  if (editingSlot === null) return null;
  return <EditScreen key={editingSlot} index={editingSlot} underlayRef={underlayRef} />;
}

function EditScreen({ index, underlayRef }: { index: number; underlayRef: RefObject<HTMLElement | null> }) {
  const { displayName, slot } = useSlotDetails(index);
  const setEditingSlot = useUiStore((state) => state.setEditingSlot);
  const clearSlot = useTeamStore((state) => state.clearSlot);
  const [replacing, setReplacing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  /** Set while our own Back is popping the history entry. */
  const ownBack = useRef(false);
  const timer = useRef<number>(0);

  /** 0: editor fully in. 1: editor off to the right and the team back in place. */
  const paint = useCallback(
    (progress: number, animate: boolean) => {
      const transition = animate ? `transform ${SLIDE_MS}ms ${SLIDE_EASE}, opacity ${SLIDE_MS}ms ${SLIDE_EASE}` : "none";
      const panel = panelRef.current;
      const dim = dimRef.current;
      const underlay = underlayRef.current;
      if (panel) {
        panel.style.transition = transition;
        panel.style.transform = `translate3d(${progress * 100}%, 0, 0)`;
      }
      if (dim) {
        dim.style.transition = transition;
        dim.style.opacity = String((1 - progress) * DIM);
      }
      if (underlay) {
        underlay.style.transition = transition;
        underlay.style.transform = `translate3d(${-(1 - progress) * UNDERLAY_SHIFT * 100}%, 0, 0)`;
      }
    },
    [underlayRef],
  );

  /** Unmounts. The team gets its own layout back first. */
  const finish = useCallback(() => {
    const underlay = underlayRef.current;
    if (underlay) {
      underlay.style.transition = "";
      underlay.style.transform = "";
    }
    setEditingSlot(null);
  }, [underlayRef, setEditingSlot]);

  const slideOut = useCallback(
    (animate: boolean) => {
      if (closing.current) return;
      closing.current = true;
      if (!animate || prefersReducedMotion()) {
        finish();
        return;
      }
      paint(1, true);
      timer.current = window.setTimeout(finish, SLIDE_MS);
    },
    [paint, finish],
  );

  /** Back from inside the app: slide away and drop the history entry. */
  const goBack = useCallback(() => {
    if (closing.current) return;
    if (editorInHistory()) {
      ownBack.current = true;
      window.history.back();
    }
    slideOut(true);
  }, [slideOut]);

  // Slide in: parked off-screen for a frame, then moved into place.
  useLayoutEffect(() => {
    if (prefersReducedMotion()) {
      paint(0, false);
      if (panelRef.current) panelRef.current.style.transform = "";
      return;
    }
    paint(1, false);
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        if (!closing.current) paint(0, true);
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [paint]);

  // Once in, drop the panel's transform: a transformed parent would trap the
  // fixed popovers and sheets inside it.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const onEnd = (event: TransitionEvent) => {
      if (event.target === panel && event.propertyName === "transform" && !closing.current) {
        panel.style.transform = "";
      }
    };
    panel.addEventListener("transitionend", onEnd);
    return () => panel.removeEventListener("transitionend", onEnd);
  }, []);

  // The team underneath is out of reach while the editor is up; focus goes
  // back to whatever opened it.
  useEffect(() => {
    const underlay = underlayRef.current;
    const opener = document.activeElement as HTMLElement | null;
    underlay?.setAttribute("inert", "");
    underlay?.setAttribute("aria-hidden", "true");
    panelRef.current?.focus({ preventScroll: true });
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const pending = timer;
    return () => {
      window.clearTimeout(pending.current);
      underlay?.removeAttribute("inert");
      underlay?.removeAttribute("aria-hidden");
      if (underlay) {
        underlay.style.transition = "";
        underlay.style.transform = "";
      }
      document.body.style.overflow = previousOverflow;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [underlayRef]);

  // The browser's back (button, key or gesture).
  useEffect(() => {
    const onPop = () => {
      if (ownBack.current) {
        ownBack.current = false;
        return;
      }
      slideOut(!browserAnimatesBack());
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [slideOut]);

  // Escape, unless a dialog or an open list inside owns it.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelector('[role="dialog"], [role="listbox"]')) return;
      goBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goBack]);

  // The slot was emptied from elsewhere (an import, a template): nothing to edit.
  const empty = slot.speciesId === null;
  useEffect(() => {
    if (empty) goBack();
  }, [empty, goBack]);

  const swipe = useEdgeSwipe(panelRef, paint, goBack);

  return (
    <>
      <div ref={dimRef} aria-hidden className="pointer-events-none fixed inset-0 z-40 bg-black opacity-0" />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="region"
        aria-label={`Edit ${displayName || `slot ${index + 1}`}`}
        className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-canvas shadow-[-12px_0_32px_rgba(0,0,0,0.12)] outline-none"
        style={{ transform: "translate3d(100%, 0, 0)" }}
      >
        <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
          <div className="mx-auto grid h-14 max-w-3xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 md:px-4">
            <button
              type="button"
              onClick={goBack}
              className="-ml-1 flex h-11 w-fit cursor-pointer items-center gap-0.5 rounded-xl pr-3 pl-1 text-[17px] text-accent transition-opacity active:opacity-50"
            >
              <ChevronLeft size={26} strokeWidth={2.25} aria-hidden />
              Team
            </button>
            <h1 className="truncate text-center text-[17px] font-semibold text-fg">{displayName}</h1>
            <div className="flex items-center justify-end">
              <TeamActionsMenu
                label="Options"
                menuLabel="Pokémon options"
                triggerClassName="flex size-11 cursor-pointer items-center justify-center rounded-xl text-accent transition-opacity active:opacity-50"
                actions={[
                  { label: "Replace Pokémon", onSelect: () => setReplacing(true) },
                  {
                    label: "Delete Pokémon",
                    danger: true,
                    // Emptying the slot closes this editor (see below).
                    onSelect: () => {
                      if (confirm(`Remove ${displayName} from this team?`)) clearSlot(index);
                    },
                  },
                ]}
              />
            </div>
          </div>
        </header>
        <div className="mx-auto max-w-3xl px-4 py-5 pb-[calc(2rem+env(safe-area-inset-bottom))] md:px-6">
          {empty ? null : <RosterSlot index={index} />}
        </div>
        {/* The swipe-back strip along the left edge, for touch. */}
        <div aria-hidden className="fixed top-0 bottom-0 left-0 z-40 w-5 touch-none" {...swipe} />
      </div>
      {/* A sibling of the panel: the panel's slide transform would trap a fixed dialog. */}
      {replacing ? <SlotPicker index={index} onDone={() => setReplacing(false)} /> : null}
    </>
  );
}

/** Drag from the left edge to pull the editor away, like iOS. */
function useEdgeSwipe(
  panelRef: RefObject<HTMLDivElement | null>,
  paint: (progress: number, animate: boolean) => void,
  onClose: () => void,
) {
  const start = useRef<{ x: number; t: number; id: number } | null>(null);

  const end = (clientX: number, timeStamp: number, cancel: boolean) => {
    const from = start.current;
    if (!from) return;
    start.current = null;
    const width = panelRef.current?.clientWidth || window.innerWidth;
    const dx = Math.max(0, clientX - from.x);
    const velocity = dx / Math.max(1, timeStamp - from.t);
    if (!cancel && (dx > width * CLOSE_SHARE || (dx > TAP_SLOP && velocity > CLOSE_VELOCITY))) onClose();
    else if (dx > 0) paint(0, true);
  };

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse") return;
      start.current = { x: event.clientX, t: event.timeStamp, id: event.pointerId };
      try {
        event.currentTarget.setPointerCapture?.(event.pointerId);
      } catch {
        // The pointer is already gone; the drag simply won't be captured.
      }
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const from = start.current;
      if (!from || event.pointerId !== from.id) return;
      const width = panelRef.current?.clientWidth || window.innerWidth;
      const dx = Math.max(0, event.clientX - from.x);
      paint(Math.min(1, dx / width), false);
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => end(event.clientX, event.timeStamp, false),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => end(event.clientX, event.timeStamp, true),
  };
}
