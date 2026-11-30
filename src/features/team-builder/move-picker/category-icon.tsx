import type { DamageCategory } from "@/types/pokemon";
import { CATEGORY_NAME } from "./move-search";

/** Monochrome category glyphs: a burst, rings, and a half-filled circle. */
const GLYPHS: Record<DamageCategory, React.ReactNode> = {
  physical: (
    <polygon
      fill="currentColor"
      points="7,0.5 8.4,3.6 11.6,2.4 10.4,5.6 13.5,7 10.4,8.4 11.6,11.6 8.4,10.4 7,13.5 5.6,10.4 2.4,11.6 3.6,8.4 0.5,7 3.6,5.6 2.4,2.4 5.6,3.6"
    />
  ),
  special: (
    <g fill="none" stroke="currentColor" strokeWidth="1.3">
      <circle cx="7" cy="7" r="6" />
      <circle cx="7" cy="7" r="3" />
      <circle cx="7" cy="7" r="0.6" fill="currentColor" />
    </g>
  ),
  status: (
    <>
      <circle cx="7" cy="7" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M7 1.4a5.6 5.6 0 0 1 0 11.2z" fill="currentColor" />
    </>
  ),
};

export function CategoryIcon({ category }: { category: DamageCategory }) {
  return (
    <svg viewBox="0 0 14 14" width={14} height={14} role="img" aria-label={CATEGORY_NAME[category]}>
      {GLYPHS[category]}
    </svg>
  );
}
