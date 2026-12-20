"use client";

/** The scrolling list of moves, for the desktop popover and the phone sheet. */
import { memo } from "react";
import { Check } from "lucide-react";
import { TypeIcon } from "@/components/ui/type-icon";
import { notLegalNote } from "@/lib/regulation";
import { humanizeSlug } from "@/lib/pokeapi/display";
import type { MoveInfo } from "@/types/pokemon";
import { WarningIcon } from "../legality";
import { describeMove } from "./move-search";

/** Highlight key of the row that reveals removed moves. */
export const REVEAL_KEY = "reveal-removed";

export interface MoveRow {
  move: MoveInfo;
  selected: boolean;
  disabled: boolean;
  /** Not allowed in this regulation. */
  removed: boolean;
}

interface MoveListProps {
  listId: string;
  rows: readonly MoveRow[];
  activeKey: string | undefined;
  optionId: (key: string) => string;
  /** The phone layout: taller rows and larger marks, for touch. */
  compact: boolean;
  regulation: string;
  query: string;
  full: boolean;
  /** Number of removed moves still hidden; 0 hides the row. */
  hiddenCount: number;
  onActivate: (key: string) => void;
  onHover: (key: string) => void;
  /** A row that can't be picked was pointed at or tapped. */
  onPeek: (key: string) => void;
}

export function MoveList({
  listId,
  rows,
  activeKey,
  optionId,
  compact,
  regulation,
  query,
  full,
  hiddenCount,
  onActivate,
  onHover,
  onPeek,
}: MoveListProps) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      {full ? (
        <p role="status" className="px-4 py-2 text-[12px] text-fg-muted">
          4 moves picked. Remove one to add another.
        </p>
      ) : null}
      {rows.length === 0 ? (
        <p className="flex h-[52px] items-center px-4 text-sm text-fg-muted">
          No moves match &quot;{query.trim()}&quot;
        </p>
      ) : null}
      <ul id={listId} role="listbox" aria-label="Moves" aria-multiselectable="true" className="p-1">
        {rows.map((row) => (
          <MoveOption
            key={row.move.name}
            id={optionId(row.move.name)}
            {...row}
            active={row.move.name === activeKey}
            compact={compact}
            regulation={regulation}
            onActivate={onActivate}
            onHover={onHover}
            onPeek={onPeek}
          />
        ))}
        {hiddenCount > 0 ? (
          <li
            id={optionId(REVEAL_KEY)}
            role="option"
            aria-selected={false}
            onClick={() => onActivate(REVEAL_KEY)}
            onMouseEnter={() => onHover(REVEAL_KEY)}
            className={`flex min-h-11 cursor-pointer items-center rounded-[10px] px-3 py-2 text-[12px] text-fg-muted ${
              activeKey === REVEAL_KEY ? "bg-void" : ""
            }`}
          >
            <span>
              {hiddenCount === 1 ? "1 move" : `${hiddenCount} moves`} not legal in this regulation{" "}
              {hiddenCount === 1 ? "is" : "are"} hidden ·{" "}
              <span className="font-semibold text-fg underline underline-offset-2">Show</span>
            </span>
          </li>
        ) : null}
      </ul>
    </div>
  );
}

interface MoveOptionProps extends MoveRow {
  id: string;
  active: boolean;
  compact: boolean;
  regulation: string;
  onActivate: (key: string) => void;
  onHover: (key: string) => void;
  onPeek: (key: string) => void;
}

// Memoised: moving the highlight should only re-render the two rows involved.
const MoveOption = memo(function MoveOption({
  id,
  move,
  selected,
  disabled,
  removed,
  active,
  compact,
  regulation,
  onActivate,
  onHover,
  onPeek,
}: MoveOptionProps) {
  return (
    <li
      id={id}
      role="option"
      aria-selected={selected}
      aria-disabled={disabled || undefined}
      aria-label={describeMove(move, removed ? regulation : undefined)}
      title={removed ? notLegalNote(regulation) : undefined}
      onClick={() => (disabled ? onPeek(move.name) : onActivate(move.name))}
      onMouseEnter={() => (disabled ? onPeek(move.name) : onHover(move.name))}
      className={`flex items-center gap-3 rounded-[10px] px-3 ${compact ? "h-11" : "h-10"} ${
        disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer"
      } ${active ? "bg-void" : ""}`}
    >
      <span
        aria-hidden
        className={`flex shrink-0 items-center justify-center border-[1.5px] ${
          compact ? "size-5 rounded-md" : "size-[18px] rounded-[5px]"
        } ${selected ? "border-fg bg-fg text-panel" : "border-hairline-strong bg-panel"}`}
      >
        {selected ? <Check size={compact ? 14 : 12} strokeWidth={3} /> : null}
      </span>
      <TypeIcon type={move.type} size={compact ? 26 : 22} title={`${humanizeSlug(move.type)} type`} />
      <span className={`min-w-0 flex-1 truncate font-semibold text-fg ${compact ? "text-[15px]" : "text-sm"}`}>
        {move.displayName}
      </span>
      {removed ? <WarningIcon /> : null}
    </li>
  );
});
