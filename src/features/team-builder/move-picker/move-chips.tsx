import { X } from "lucide-react";
import { TypeIcon, typeColorVar } from "@/components/ui/type-icon";
import { notLegalNote } from "@/lib/regulation";
import { humanizeSlug } from "@/lib/pokeapi/display";
import type { MoveInfo } from "@/types/pokemon";
import { HiddenNote, WarningIcon } from "../legality";

interface MoveChipsProps {
  moves: readonly string[];
  illegal: readonly string[];
  regulation: string;
  moveInfo: (slug: string) => MoveInfo | undefined;
  onRemove: (index: number, button: HTMLButtonElement) => void;
  /** Two columns with larger targets, for the phone sheet. */
  grid?: boolean;
}

/** The picked moves, in slot order. */
export function MoveChips({ moves, illegal, regulation, moveInfo, onRemove, grid }: MoveChipsProps) {
  return (
    <ul aria-label="Picked moves" className={grid ? "grid grid-cols-2 gap-1.5" : "contents"}>
      {moves.map((slug, i) => {
        const info = moveInfo(slug);
        const name = info?.displayName ?? humanizeSlug(slug);
        const flagged = illegal.includes(slug);
        return (
          <li
            key={`${slug}-${i}`}
            title={flagged ? notLegalNote(regulation) : undefined}
            className={`flex min-w-0 items-center gap-1.5 rounded-[10px] border-[1.5px] pr-1 pl-1.5 ${
              grid ? "h-9" : "h-8"
            } ${flagged ? "border-dashed border-warn bg-warn/5" : "bg-panel"}`}
            style={info && !flagged ? { borderColor: typeColorVar(info.type) } : undefined}
          >
            {flagged ? <WarningIcon /> : info ? <TypeIcon type={info.type} size={18} /> : null}
            <span
              className={`truncate font-display text-[13px] font-semibold text-fg ${grid ? "flex-1" : ""}`}
            >
              {name}
              {info ? <span className="sr-only">, {humanizeSlug(info.type)} type</span> : null}
              {flagged ? <HiddenNote regulation={regulation} /> : null}
            </span>
            <button
              type="button"
              aria-label={`Remove ${name}`}
              onClick={(event) => onRemove(i, event.currentTarget)}
              className={`flex shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-muted hover:bg-void hover:text-fg ${
                grid ? "size-8" : "size-6"
              }`}
            >
              <X size={12} strokeWidth={2.5} aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
