"use client";

import { useEffect, type RefObject } from "react";

const FOCUSABLE = [
  "a[href]",
  "button:not(:disabled)",
  "input:not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

/**
 * Keyboard behaviour of a modal: focus moves in and returns on close, Tab stays
 * inside, and Escape asks to close unless something inside already used it.
 */
export function useModalDialog(
  panelRef: RefObject<HTMLElement | null>,
  onEscape: () => void,
  /** Focused on open; the panel itself (needs `tabIndex={-1}`) by default. */
  initialRef?: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    (initialRef ?? panelRef).current?.focus();
    return () => opener?.focus();
  }, [panelRef, initialRef]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        onEscape();
      } else if (event.key === "Tab" && panelRef.current) {
        const targets = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (targets.length === 0) return;
        event.preventDefault();
        const at = targets.indexOf(document.activeElement as HTMLElement);
        const step = event.shiftKey ? -1 : 1;
        const from = at === -1 && event.shiftKey ? 0 : at;
        targets[(from + step + targets.length) % targets.length].focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panelRef, onEscape]);
}
