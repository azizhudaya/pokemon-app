import type { MoveBadgeInfo } from "./badges";

interface MoveBadgeProps {
  badge: MoveBadgeInfo;
}

const TONE_BY_KIND: Record<MoveBadgeInfo["kind"], string> = {
  "priority-plus": "var(--accent)",
  "priority-minus": "var(--alert)",
  prankster: "var(--info)",
  "speed-control": "var(--warn)",
};

export function MoveBadge({ badge }: MoveBadgeProps) {
  const tone = TONE_BY_KIND[badge.kind];
  return (
    <span
      title={badge.description}
      aria-label={badge.description}
      className="mono shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium"
      style={{ color: tone, background: `color-mix(in srgb, ${tone} 12%, var(--surface))` }}
    >
      {badge.label}
    </span>
  );
}
