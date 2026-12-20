import type { PokemonType } from "@/types/pokemon";
import { TypeIcon, typeColorVar } from "./type-icon";

interface TypeBadgeProps {
  type: PokemonType;
  size?: "xs" | "sm" | "md";
  /** "filled": tinted pill with icon. "outline": icon and name only, for dense tables. */
  variant?: "filled" | "outline";
}

const SIZES = {
  xs: { icon: 14, text: "text-[11px]", pad: "py-0.5 pl-0.5 pr-2 gap-1" },
  sm: { icon: 16, text: "text-[12px]", pad: "py-0.5 pl-0.5 pr-2.5 gap-1.5" },
  md: { icon: 20, text: "text-[13px]", pad: "py-1 pl-1 pr-3 gap-1.5" },
} as const;

function typeName(type: PokemonType): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

export function TypeBadge({ type, size = "sm", variant = "filled" }: TypeBadgeProps) {
  const s = SIZES[size];
  const name = typeName(type);

  if (variant === "outline") {
    return (
      <span className={`inline-flex items-center gap-1.5 font-medium text-fg ${s.text}`}>
        <TypeIcon type={type} size={s.icon} />
        {name}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium text-fg ${s.text} ${s.pad}`}
      style={{ background: `color-mix(in srgb, ${typeColorVar(type)} 16%, var(--surface))` }}
    >
      <TypeIcon type={type} size={s.icon} />
      {name}
    </span>
  );
}

export function getTypeColorVar(type: PokemonType): string {
  return typeColorVar(type);
}
