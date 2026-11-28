/**
 * Shared motion, so every interactive surface moves with the same rhythm
 * (ui-ux-pro-max: motion-consistency, state-transition, scale-feedback,
 * transform-performance, reduced motion).
 *
 * - Hover: 200 ms, decelerating; lifts 2 px with a soft shadow (pointer
 *   devices only, so touch screens don't get a stuck hover).
 * - Press: settles with a slight scale, faster than the hover.
 * - Only translate/scale, opacity, shadow and border colour animate: no
 *   reflow. (Tailwind v4 moves with the `translate`/`scale` properties,
 *   not `transform`, so those are what the transition lists.)
 */
export const CARD_MOTION = [
  "transition-[translate,scale,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
  "[@media(hover:hover)]:hover:-translate-y-0.5",
  "[@media(hover:hover)]:hover:border-hairline-strong",
  "[@media(hover:hover)]:hover:shadow-[0_10px_28px_-12px_rgba(29,29,31,0.18)]",
  "active:translate-y-0 active:scale-[0.985] active:shadow-none active:duration-100",
  "motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100",
].join(" ");

/** Fades new content in when it replaces old content in the same place. */
export const CROSSFADE = "transition-opacity duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] starting:opacity-0";

/** A small inner element that follows its card's hover (use with `group`). */
export const GROUP_HOVER_ZOOM =
  "transition-transform duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] [@media(hover:hover)]:group-hover:scale-[1.04] motion-reduce:transition-none";
