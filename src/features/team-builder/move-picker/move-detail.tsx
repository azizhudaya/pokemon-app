import { TypeIcon } from "@/components/ui/type-icon";
import { notLegalNote } from "@/lib/regulation";
import { humanizeSlug } from "@/lib/pokeapi/display";
import type { MoveInfo } from "@/types/pokemon";
import { CategoryIcon } from "./category-icon";
import { accuracyLabel, CATEGORY_NAME, powerLabel } from "./move-search";

interface MoveDetailProps {
  move: MoveInfo;
  /** Not allowed in this regulation. */
  removed: boolean;
  regulation: string;
}

/**
 * Everything about the highlighted or hovered move, under the list. Hidden from
 * screen readers: each option already reads all of it out.
 */
export function MoveDetail({ move, removed, regulation }: MoveDetailProps) {
  const stats = [
    ["Pow", powerLabel(move)],
    ["Acc", accuracyLabel(move)],
    ["PP", String(move.pp)],
  ] as const;
  return (
    <div
      aria-hidden
      data-testid="move-footer"
      className="shrink-0 border-t border-hairline bg-panel-elev px-4 py-2.5"
    >
      <div className="flex items-center gap-2">
        <TypeIcon type={move.type} size={18} />
        <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-fg">{move.displayName}</p>
        <span className="flex shrink-0 items-center gap-1 text-[12px] text-fg-dim">
          <CategoryIcon category={move.category} />
          {CATEGORY_NAME[move.category]}
        </span>
      </div>
      <p className="mono mt-1 flex gap-3 text-[12px] text-fg">
        <span className="text-fg-dim">{humanizeSlug(move.type)}</span>
        {stats.map(([label, value]) => (
          <span key={label}>
            <span className="text-fg-muted">{label}</span> {value}
          </span>
        ))}
      </p>
      <p className={`mt-1 line-clamp-3 text-[12px] ${removed ? "text-warn" : "text-fg-muted"}`}>
        {removed ? `${notLegalNote(regulation)}. ` : ""}
        {move.shortDesc}
      </p>
    </div>
  );
}
