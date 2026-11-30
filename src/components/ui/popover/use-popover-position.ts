"use client";

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";
import { placePopover, POPOVER_GAP, type PopoverLimits } from "./place-popover";

/**
 * Style for a `position: fixed` popover attached to its field (fixed, so no
 * card that clips its overflow can cut it off), kept there as the page moves.
 * Pass `limits` as a module constant: a new object each render re-measures.
 */
export function usePopoverPosition(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  limits: PopoverLimits,
) {
  const [style, setStyle] = useState<CSSProperties>({ visibility: "hidden" });
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const anchor = anchorRef.current?.getBoundingClientRect();
      if (!anchor) return;
      const viewport = { width: window.innerWidth, height: window.innerHeight };
      const { side, offsetLeft, width, maxHeight } = placePopover(anchor, viewport, limits);
      const next: CSSProperties = {
        left: anchor.left + offsetLeft,
        width,
        maxHeight,
        ...(side === "below"
          ? { top: anchor.bottom + POPOVER_GAP }
          : { bottom: viewport.height - anchor.top + POPOVER_GAP }),
      };
      // Scrolling inside the popover lands here too: skip re-renders for nothing.
      setStyle((current) => (sameStyle(current, next) ? current : next));
    };
    place();
    window.addEventListener("resize", place);
    // Capture, to follow scrolling in any ancestor.
    window.addEventListener("scroll", place, true);
    // The field can grow, e.g. as chips wrap.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    if (anchorRef.current) observer?.observe(anchorRef.current);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      observer?.disconnect();
    };
  }, [open, anchorRef, limits]);
  return style;
}

function sameStyle(a: CSSProperties, b: CSSProperties): boolean {
  const keys = Object.keys(b) as (keyof CSSProperties)[];
  return Object.keys(a).length === keys.length && keys.every((key) => a[key] === b[key]);
}
