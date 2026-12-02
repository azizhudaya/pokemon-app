"use client";

import {
  memo,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  usePickerEntries,
  useRegulationLabel,
  type PickerEntry,
} from "@/features/pokemon-data/hooks";
import { useDebouncedValue } from "@/components/ui/hooks/use-debounced-value";
import { usePopoverPosition } from "@/components/ui/popover/use-popover-position";
import { useMediaQuery } from "@/components/ui/hooks/use-media-query";
import { PHONE_QUERY, SelectSheet } from "@/components/ui/select-sheet";
import { ChevronDown } from "lucide-react";
import { humanizeSlug } from "@/lib/pokeapi/display";
import { X } from "lucide-react";

export interface PickedPokemon {
  id: number;
  name: string;
  /** Set when a Mega row was picked, or the slot is Mega Evolved. */
  megaStone?: string;
}

interface PokemonPickerProps {
  value: PickedPokemon | null;
  onSelect: (payload: PickedPokemon | null) => void;
}

const LIST_LIMITS = { maxHeight: 288 };

export function PokemonPicker({ value, onSelect }: PokemonPickerProps) {
  const { entries, isLoading, isError } = usePickerEntries();
  const regulationLabel = useRegulationLabel();
  const [rawQuery, setRawQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const listStyle = usePopoverPosition(open, anchorRef, LIST_LIMITS);
  const listboxId = useId();
  const phone = useMediaQuery(PHONE_QUERY);
  const [sheetOpen, setSheetOpen] = useState(false);

  const debouncedQuery = useDebouncedValue(rawQuery, 300);

  const normalized = debouncedQuery.trim().toLowerCase();
  const suggestions = useMemo(() => {
    if (!normalized) return entries;
    return entries.filter(
      (entry) => entry.name.includes(normalized) || entry.displayName.toLowerCase().includes(normalized),
    );
  }, [entries, normalized]);

  // Only keyboard moves scroll the list; scrolling on hover would make it creep.
  const moveActive = (next: number) => {
    setActiveIndex(next);
    document.getElementById(`${listboxId}-opt-${next}`)?.scrollIntoView({ block: "nearest" });
  };

  // Reset highlight when the query changes. This is the idiomatic "reset-state-
  // on-prop-change" pattern from the React docs; cheaper than a useEffect
  // cascade and avoids the react-hooks lint rule.
  const [trackedQuery, setTrackedQuery] = useState(debouncedQuery);
  if (trackedQuery !== debouncedQuery) {
    setTrackedQuery(debouncedQuery);
    setActiveIndex(0);
  }

  const handleSelect = useCallback(
    ({ id, name, megaStone }: PickerEntry) => {
      onSelect({ id, name, ...(megaStone ? { megaStone } : {}) });
      setRawQuery("");
      setOpen(false);
      inputRef.current?.blur();
    },
    [onSelect],
  );

  const handleKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      moveActive(Math.max(Math.min(activeIndex + 1, suggestions.length - 1), 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(Math.max(activeIndex - 1, 0));
    } else if (event.key === "Enter") {
      if (suggestions[activeIndex]) {
        event.preventDefault();
        handleSelect(suggestions[activeIndex]);
      }
    } else if (event.key === "Escape") {
      setOpen(false);
      setRawQuery("");
      inputRef.current?.blur();
    }
  };

  const selectedKey = value && (value.megaStone ? `${value.id}:${value.megaStone}` : String(value.id));
  // A saved Pokémon may be missing from the list (e.g. not legal here).
  const displayValue = value
    ? (entries.find((entry) => entry.key === selectedKey)?.displayName ?? humanizeSlug(value.name))
    : "";
  const placeholder = isLoading ? "Loading Pokédex…" : isError ? "Pokédex unavailable" : "Choose a Pokémon";

  if (phone) {
    // Phones: the name is a button that opens the Pokédex in a bottom sheet.
    return (
      <div>
        <div className="-mx-2 flex items-center gap-2 rounded-xl px-2 py-1">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            aria-label={displayValue ? `Pokémon: ${displayValue}. Change` : "Choose a Pokémon"}
            disabled={isLoading || isError}
            onClick={() => setSheetOpen(true)}
            className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left disabled:cursor-not-allowed"
          >
            <span
              className={`truncate text-base font-semibold tracking-snug ${displayValue ? "text-fg" : "font-medium text-fg-muted"}`}
            >
              {displayValue || placeholder}
            </span>
            <ChevronDown size={16} strokeWidth={1.75} aria-hidden className="shrink-0 text-fg-muted" />
          </button>
          {value ? (
            <button
              type="button"
              onClick={() => onSelect(null)}
              aria-label="Remove Pokémon"
              className="flex size-9 shrink-0 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-void hover:text-fg"
            >
              <X size={16} strokeWidth={2} aria-hidden />
            </button>
          ) : null}
        </div>
        {sheetOpen ? (
          <SelectSheet
            label="Pokémon"
            options={suggestions}
            totalCount={entries.length}
            getKey={(entry) => entry.key}
            isSelected={(entry) => entry.key === selectedKey}
            renderOption={(entry) => (
              <>
                <span className="min-w-0 flex-1 truncate">{entry.displayName}</span>
                <span className="mono text-caption text-fg-muted">#{entry.dexNo}</span>
              </>
            )}
            onPick={handleSelect}
            query={rawQuery}
            onQueryChange={setRawQuery}
            empty={`No Pokémon${regulationLabel ? ` in ${regulationLabel}` : ""} match "${debouncedQuery.trim()}"`}
            onClose={() => {
              setSheetOpen(false);
              setRawQuery("");
            }}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div ref={anchorRef}>
      <div className="group -mx-2 flex items-center gap-2 rounded-xl border border-transparent px-2 py-1 transition-colors hover:border-hairline-strong focus-within:border-fg focus-within:bg-panel">
        <input
          ref={inputRef}
          type="text"
          value={open ? rawQuery : rawQuery || displayValue}
          onChange={(e) => {
            setRawQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            // The list reopens at the top, so the highlight starts there too.
            setActiveIndex(0);
            setOpen(true);
          }}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={handleKey}
          placeholder={placeholder}
          disabled={isLoading || isError}
          aria-label="Pokémon search"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && suggestions[activeIndex] ? `${listboxId}-opt-${activeIndex}` : undefined
          }
          // Smaller on phones so Mega and form names fit beside the sprite.
          className="w-full min-w-0 truncate bg-transparent text-base font-semibold sm:text-feature tracking-snug text-fg outline-none placeholder:font-medium placeholder:text-fg-muted"
          role="combobox"
        />
        {value ? (
          <button
            type="button"
            onClick={() => {
              onSelect(null);
              setRawQuery("");
            }}
            aria-label="Remove Pokémon"
            className="flex size-7 shrink-0 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-void hover:text-fg"
          >
            <X size={16} strokeWidth={2} aria-hidden />
          </button>
        ) : null}
      </div>
      {open && !isLoading && !isError ? (
        <ul
          id={listboxId}
          role="listbox"
          // Pressing an option or dragging the scrollbar must not blur the input.
          onMouseDown={(e) => e.preventDefault()}
          style={listStyle}
          // Fixed: the editor card clips its overflow, and an empty slot is barely taller than the field.
          className="fixed z-40 overflow-auto overscroll-contain rounded-xl border border-hairline bg-panel p-1 shadow-[0_12px_32px_rgba(0,0,0,0.08)] animate-slide-up"
        >
          {suggestions.length === 0 ? (
            <li role="presentation" className="px-2.5 py-2 text-sm text-fg-muted">
              No Pokémon{regulationLabel ? ` in ${regulationLabel}` : ""} match &quot;{debouncedQuery.trim()}&quot;
            </li>
          ) : null}
          {suggestions.map((entry, i) => (
            <PickerOption
              key={entry.key}
              id={`${listboxId}-opt-${i}`}
              index={i}
              entry={entry}
              active={i === activeIndex}
              onPick={handleSelect}
              onHover={setActiveIndex}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

interface PickerOptionProps {
  id: string;
  index: number;
  entry: PickerEntry;
  active: boolean;
  onPick: (entry: PickerEntry) => void;
  onHover: (index: number) => void;
}

// Memoised: the list holds hundreds of rows, and a hover should only
// re-render the two whose highlight changed.
const PickerOption = memo(function PickerOption({
  id,
  index,
  entry,
  active,
  onPick,
  onHover,
}: PickerOptionProps) {
  return (
    <li
      id={id}
      role="option"
      aria-selected={active}
      onClick={() => onPick(entry)}
      onMouseEnter={() => onHover(index)}
      className={`flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-sm ${
        active ? "bg-void text-fg" : "text-fg-dim"
      }`}
    >
      <span>{entry.displayName}</span>
      <span className="mono text-caption text-fg-muted">#{entry.dexNo}</span>
    </li>
  );
});
