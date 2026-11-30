const MARGIN = 8;
/** Space between the field and the popover. */
export const POPOVER_GAP = 6;
export interface PopoverLimits {
  maxHeight: number;
  /** Without these the popover is as wide as its field. */
  minWidth?: number;
  maxWidth?: number;
}

export interface Anchor {
  left: number;
  top: number;
  bottom: number;
  width: number;
}

export interface Placement {
  side: "below" | "above";
  /** Horizontal shift from the field's left edge. */
  offsetLeft: number;
  width: number;
  maxHeight: number;
}

/**
 * The field's width within the limits, below the field unless there is more room
 * above, and always inside the window.
 */
export function placePopover(
  anchor: Anchor,
  viewport: { width: number; height: number },
  { maxHeight: tallest, minWidth = 0, maxWidth = Infinity }: PopoverLimits,
): Placement {
  const width = Math.min(Math.max(anchor.width, minWidth), maxWidth, viewport.width - 2 * MARGIN);
  const below = viewport.height - anchor.bottom - POPOVER_GAP - MARGIN;
  const above = anchor.top - POPOVER_GAP - MARGIN;
  const side = below >= tallest || below >= above ? "below" : "above";
  const maxHeight = Math.min(tallest, Math.max(side === "below" ? below : above, 0));
  const left = Math.max(MARGIN, Math.min(anchor.left, viewport.width - MARGIN - width));
  return { side, offsetLeft: left - anchor.left, width, maxHeight };
}
