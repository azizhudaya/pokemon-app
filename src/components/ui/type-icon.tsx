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

interface TypeIconProps {
  type: PokemonType;
  /** Diameter in px. */
  size?: number;
  /** Accessible name; omit when a visible label sits next to the icon. */
  title?: string;
  className?: string;
}

export function TypeIcon({ type, size = 20, title, className = "" }: TypeIconProps) {
  const { shapes } = TYPE_ICON_DATA[type];
  return (
    <svg
      viewBox="0 0 256 256"
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={`shrink-0 ${className}`}
    >
      {shapes.map((shape, i) => {
        const fill = shape.paint === "glyph" ? "#ffffff" : shape.paint;
        return shape.el === "circle" ? (
          <circle key={i} cx={shape.cx} cy={shape.cy} r={shape.r} fill={fill} />
        ) : (
          <path key={i} d={shape.d} fill={fill} />
        );
      })}
    </svg>
  );
}
