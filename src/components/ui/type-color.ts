import type { PokemonType } from "@/types/pokemon";
import { TYPE_ICON_DATA } from "./type-icon-data";

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const s = parseInt(hex.slice(i, i + 2), 16) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two #rrggbb colours. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * The single colour of a type, used everywhere: icon disc, type pill, move
 * outline, charts. Same value as the --type-* CSS tokens.
 */
export function typeHex(type: PokemonType): string {
  return TYPE_ICON_DATA[type].color;
}
