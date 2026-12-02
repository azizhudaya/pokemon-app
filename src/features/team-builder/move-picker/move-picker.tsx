"use client";

/**
 * One multi-select "Moves" field per Pokémon, up to four, picked in slot order.
 * A popover on wide screens, a bottom sheet on phones.
 */
import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import { useMediaQuery } from "@/components/ui/hooks/use-media-query";
import { usePopoverPosition } from "@/components/ui/popover/use-popover-position";
import { compareMoves } from "@/lib/regulation";
import { MOVE_SLOTS } from "@/store/team-store";
import type { MoveInfo } from "@/types/pokemon";
import { MoveChips } from "./move-chips";
import { MoveDetail } from "./move-detail";
import { MoveList, REVEAL_KEY, type MoveRow } from "./move-list";
import { MoveSheet } from "./move-sheet";
import { searchMoves, stepKey } from "./move-search";

const POPOVER_LIMITS = { minWidth: 360, maxWidth: 420, maxHeight: 420 };

interface MovePickerProps {
  /** Moves the species may use, in browsing order. */
  moves: readonly MoveInfo[];
  /** Moves it can use in another regulation but not this one. */
  removed: readonly MoveInfo[];
  /** Picked move slugs, in slot order. */
  value: readonly string[];
  /** Picked moves to flag. */
  illegal: readonly string[];
  regulation: string;
  /** Details of any move, including ones not offered here. */
  moveInfo: (slug: string) => MoveInfo | undefined;
  onChange: (moves: string[]) => void;
}

export function MovePicker({
  moves,
  removed,
  value,
  illegal,
  regulation,
  moveInfo,
  onChange,
}: MovePickerProps) {
  const phone = useMediaQuery("(max-width: 640px)");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState<string | null>(null);
  // A row that can't be picked, being looked at: described, never highlighted.
  const [peeked, setPeeked] = useState<string | null>(null);
  const [showRemoved, setShowRemoved] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const popoverStyle = usePopoverPosition(open && !phone, fieldRef, POPOVER_LIMITS);
  const id = useId();
  const inputId = `${id}-input`;
  const listId = `${id}-list`;
  const optionId = useCallback((key: string) => `${id}-option-${key}`, [id]);

  const full = value.length >= MOVE_SLOTS;
  const removedNames = new Set(removed.map((move) => move.name));
  const listed = showRemoved ? [...moves, ...removed].sort(compareMoves) : moves;
  const rows: MoveRow[] = open
    ? searchMoves(listed, query).map((move) => {
        const selected = value.includes(move.name);
        const isRemoved = removedNames.has(move.name);
        return { move, selected, removed: isRemoved, disabled: isRemoved || (full && !selected) };
      })
    : [];
  const hiddenCount = showRemoved ? 0 : removed.length;
  /** What the highlight can land on. */
  const keys = [
    ...rows.filter((row) => !row.disabled).map((row) => row.move.name),
    ...(hiddenCount > 0 ? [REVEAL_KEY] : []),
  ];
  const activeKey = highlight !== null && keys.includes(highlight) ? highlight : keys[0];
  const detailed = rows.find((row) => row.move.name === (peeked ?? activeKey));

  /** Moves the highlight; `null` lets it fall back to the first row. */
  const highlightRow = useCallback((key: string | null) => {
    setHighlight(key);
    setPeeked(null);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    highlightRow(null);
  }, [highlightRow]);

  const toggle = (slug: string) => {
    if (value.includes(slug)) onChange(value.filter((move) => move !== slug));
    else if (!full) onChange([...value, slug]);
  };

  const activate = (key: string) => {
    highlightRow(key);
    if (key === REVEAL_KEY) {
      setShowRemoved(true);
      return;
    }
    toggle(key);
    if (!query) return;
    // A pick ends the search: show the whole list again, on the picked move.
    setQuery("");
    requestAnimationFrame(() =>
      document.getElementById(optionId(key))?.scrollIntoView?.({ block: "nearest" }),
    );
  };
  // A stable identity, so memoised rows don't re-render on every keystroke.
  const activateRef = useRef(activate);
  useLayoutEffect(() => {
    activateRef.current = activate;
  });
  const handleActivate = useCallback((key: string) => activateRef.current(key), []);

  const remove = (index: number, button: HTMLButtonElement) => {
    const usedKeyboard = document.activeElement === button;
    onChange(value.filter((_, i) => i !== index));
    // The focused button is about to disappear: hand focus back without opening.
    if (usedKeyboard && !phone) {
      inputRef.current?.focus();
      setOpen(false);
    }
  };

  const handleKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !query) {
      if (value.length === 0) return;
      event.preventDefault();
      onChange(value.slice(0, -1));
    } else if (event.key === "Escape") {
      if (!open) return;
      if (query) {
        event.preventDefault();
        setQuery("");
      } else if (!phone) {
        event.preventDefault();
        close();
      }
      // On a phone the sheet hears it and slides itself closed.
    } else if (event.key === "Tab") {
      // The sheet is modal: Tab moves within it instead.
      if (!phone) close();
    } else if (!open) {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      setOpen(true);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeKey) activate(activeKey);
    } else {
      const next = stepKey(keys, activeKey, event.key);
      if (next === undefined) return;
      event.preventDefault();
      highlightRow(next);
      // Only keyboard moves scroll; scrolling on hover would make the list creep.
      document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
    }
  };

  const count = `${value.length}/${MOVE_SLOTS}`;
  const chips = { moves: value, illegal, regulation, moveInfo, onRemove: remove };

  const search = (
    <input
      ref={inputRef}
      id={inputId}
      type="text"
      role="combobox"
      autoComplete="off"
      aria-label={phone ? "Search moves" : undefined}
      aria-expanded={open}
      aria-controls={listId}
      aria-autocomplete="list"
      aria-activedescendant={open && activeKey ? optionId(activeKey) : undefined}
      value={query}
      placeholder={phone || value.length > 0 ? "Search moves…" : "Add up to 4 moves"}
      onChange={(event) => {
        setQuery(event.target.value);
        highlightRow(null);
        setOpen(true);
      }}
      onFocus={() => setOpen(true)}
      onClick={() => setOpen(true)}
      onBlur={phone ? undefined : close}
      onKeyDown={handleKey}
      className={
        phone
          ? "field mx-4 h-10 w-auto shrink-0"
          : "h-8 min-w-[100px] flex-1 bg-transparent px-1 text-sm text-fg outline-none placeholder:text-fg-muted"
      }
    />
  );

  const list = (
    <MoveList
      listId={listId}
      rows={rows}
      activeKey={activeKey}
      optionId={optionId}
      compact={phone}
      regulation={regulation}
      query={query}
      full={full}
      hiddenCount={hiddenCount}
      onActivate={handleActivate}
      onHover={highlightRow}
      onPeek={setPeeked}
    />
  );

  const detail = detailed ? (
    <MoveDetail move={detailed.move} removed={detailed.removed} regulation={regulation} />
  ) : null;

  return (
    <div
      className="flex flex-col gap-1.5"
      // Pressing a chip, a row or a scrollbar must not blur the search input.
      onMouseDown={(event) => {
        if (!phone && event.target !== inputRef.current) event.preventDefault();
      }}
    >
      <div className="flex items-baseline justify-between">
        <label htmlFor={phone ? undefined : inputId} className="text-[12px] text-fg-muted">
          Moves
        </label>
        <span aria-live="polite" className="mono text-[12px] text-fg-muted">
          {count}
        </span>
      </div>

      <div
        ref={fieldRef}
        onClick={(event) => {
          if ((event.target as Element).closest("button")) return;
          if (!phone) inputRef.current?.focus();
          setOpen(true);
        }}
        className={`flex min-h-12 cursor-text flex-wrap items-center gap-1.5 rounded-xl border bg-panel px-2 py-[7px] ${
          open
            ? "border-fg ring-3 ring-fg/8"
            : "border-hairline focus-within:border-fg focus-within:ring-3 focus-within:ring-fg/8"
        }`}
      >
        <MoveChips {...chips} />
        {phone ? (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
            className="h-8 min-w-[100px] flex-1 cursor-pointer px-1 text-left text-sm text-fg-muted"
          >
            {value.length > 0 ? "Edit moves" : "Add up to 4 moves"}
          </button>
        ) : (
          search
        )}
      </div>

      {open && phone ? (
        <MoveSheet count={count} onClose={close}>
          {value.length > 0 ? (
            <div className="shrink-0 px-4 pb-2">
              <MoveChips {...chips} grid />
            </div>
          ) : null}
          {search}
          {list}
          {detail}
        </MoveSheet>
      ) : null}

      {open && !phone ? (
        <div
          className="fixed z-40 flex flex-col overflow-hidden rounded-[14px] border border-hairline bg-panel shadow-[0_12px_32px_rgba(0,0,0,0.10)]"
          style={popoverStyle}
        >
          {list}
          {detail}
        </div>
      ) : null}
    </div>
  );
}
