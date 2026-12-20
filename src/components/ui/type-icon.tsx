import type { PokemonType } from "@/types/pokemon";
import { TYPE_ICON_DATA } from "./type-icon-data";

/**
 * Pokémon type icon: a coloured disc with the type's symbol, as in Scarlet and
 * Violet. Artwork from partywhale/pokemon-type-icons (MIT); see
 * type-icon-data.ts for the licence and scripts/gen-type-icons.mjs to update.
 */

export function typeColorVar(type: PokemonType): string {
  return `var(--type-${type})`;
}

/** A wash of a type's colour, for sprite backdrops; neutral without a type. */
export function typeTint(type: PokemonType | undefined, percent: number): string {
  return type
    ? `color-mix(in srgb, ${typeColorVar(type)} ${percent}%, var(--surface))`
    : "var(--surface-sunk)";
}

interface TypeIconProps {
  type: PokemonType;
  /** Diameter in px. */
  size?: number;
  /** Accessible name; omit when a visible label sits next to the icon. */
  title?: string;
  className?: string;
  /**
   * Draw only the white symbol, for use on a coloured background. Detail
   * shapes that normally match the disc are painted this colour instead.
   */
  glyphOn?: string;
  /** Glyph colour when drawn on a pill (`glyphOn`); defaults to white. */
  glyphColor?: string;
}

export function TypeIcon({ type, size = 20, title, className = "", glyphOn, glyphColor = "#ffffff" }: TypeIconProps) {
  const all = TYPE_ICON_DATA[type].shapes;
  const shapes = glyphOn ? all.filter((s) => !(s.el === "circle" && s.r === 128)) : all;
  return (
    <svg
      viewBox={glyphOn ? "30 30 196 196" : "0 0 256 256"}
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={`shrink-0 ${className}`}
    >
      {shapes.map((shape, i) => {
        const fill = shape.paint === "glyph" ? (glyphOn ? glyphColor : "#ffffff") : glyphOn ?? shape.paint;
        return shape.el === "circle" ? (
          <circle key={i} cx={shape.cx} cy={shape.cy} r={shape.r} fill={fill} />
        ) : (
          <path key={i} d={shape.d} fill={fill} />
        );
      })}
    </svg>
  );
}
