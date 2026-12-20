"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes } from "react";

/** The option that is current, whichever ARIA attribute the caller uses for it. */
const ACTIVE = '[aria-selected="true"],[aria-pressed="true"],[aria-current="page"]';

interface SegmentedProps extends HTMLAttributes<HTMLElement> {
  as?: "div" | "nav";
}

/**
 * The `.seg` track with a pill that slides to the current option. Children stay
 * plain buttons or links; this only measures whichever one is current. Without
 * a measurement (server render, no layout) the option paints its own fill.
 */
export function Segmented({ as = "div", className, children, ...rest }: SegmentedProps) {
  const Tag = as as "div";
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ x: number; w: number } | null>(null);

  const measure = useCallback(() => {
    const active = Array.from(ref.current?.children ?? []).find((child) => child.matches(ACTIVE)) as
      | HTMLElement
      | undefined;
    // No layout yet (hidden or collapsed): let the option paint its own fill.
    const next = active && active.offsetWidth > 0 ? { x: active.offsetLeft, w: active.offsetWidth } : null;
    setBox((prev) => (prev?.x === next?.x && prev?.w === next?.w ? prev : next));
  }, []);

  // After every render: the current option may have changed.
  useLayoutEffect(measure);

  // Fonts loading or the viewport changing can resize the options.
  useEffect(() => {
    const root = ref.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [measure]);

  return (
    <Tag ref={ref} className={className ? `seg ${className}` : "seg"} data-slide={box ? "" : undefined} {...rest}>
      {box ? (
        <span aria-hidden className="seg-pill" style={{ width: box.w, transform: `translateX(${box.x}px)` }} />
      ) : null}
      {children}
    </Tag>
  );
}
