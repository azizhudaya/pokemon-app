import type { PokemonType } from "@/types/pokemon";
import { TYPE_ICON_DATA } from "./type-icon-data";

function channels(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

/** WCAG contrast ratio of white text on the given #rrggbb background. */
export function contrastWithWhite(hex: string): number {
  const [r, g, b] = channels(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

const cache = new Map<PokemonType, string>();

/**
 * A type's colour, darkened only as far as needed for white text to stay
 * readable on it. Used for solid type pills.
 */
export function solidTypeColor(type: PokemonType): string {
  const cached = cache.get(type);
  if (cached) return cached;

  let color = TYPE_ICON_DATA[type].color;
  while (contrastWithWhite(color) < 4.5) {
    color = `#${channels(color)
      .map((c) => Math.floor(c * 0.96).toString(16).padStart(2, "0"))
      .join("")}`;
  }
  cache.set(type, color);
  return color;
}
