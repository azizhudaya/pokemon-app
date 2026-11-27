"use client";

import {
  memo,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePokemonIndex } from "@/features/pokemon-data/hooks";
import { useDebouncedValue } from "@/components/ui/hooks/use-debounced-value";
import type { PokemonIndexEntry } from "@/types/pokemon";
import { X } from "lucide-react";

interface PokemonPickerProps {
  value: { id: number; name: string } | null;
  onSelect: (payload: { id: number; name: string } | null) => void;
}

export function PokemonPicker({ value, onSelect }: PokemonPickerProps) {
  const { data: index, isLoading, isError } = usePokemonIndex();
  const [rawQuery, setRawQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const debouncedQuery = useDebouncedValue(rawQuery, 300);

  const suggestions = useMemo(() => {
    if (!index) return [];
    const normalized = debouncedQuery.trim().toLowerCase();
    if (!normalized) return index;
    return index.filter((entry) => entry.name.includes(normalized));
  }, [index, debouncedQuery]);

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
    (entry: PokemonIndexEntry) => {
      onSelect({ id: entry.id, name: entry.name });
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

  const displayValue = value ? toDisplay(value.name) : "";
  const placeholder = isLoading ? "Loading Pokédex…" : isError ? "Pokédex unavailable" : "Choose a Pokémon";

  return (
    <div className="relative">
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
          className="w-full min-w-0 bg-transparent text-feature font-semibold tracking-snug text-fg outline-none placeholder:font-medium placeholder:text-fg-muted"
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
      {open && suggestions.length > 0 ? (
        <ul
          id={listboxId}
          role="listbox"
          // Pressing an option or dragging the scrollbar must not blur the input.
          onMouseDown={(e) => e.preventDefault()}
          className="absolute z-20 top-full left-0 right-0 mt-1.5 max-h-72 overflow-auto rounded-xl border border-hairline bg-panel p-1 shadow-[0_12px_32px_rgba(0,0,0,0.08)] animate-slide-up"
        >
          {suggestions.map((entry, i) => (
            <PickerOption
              key={entry.id}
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
  entry: PokemonIndexEntry;
  active: boolean;
  onPick: (entry: PokemonIndexEntry) => void;
  onHover: (index: number) => void;
}

// Memoised: the list holds the whole Pokédex, and a hover should only
// re-render the two rows whose highlight changed.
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
      <span className="mono text-caption text-fg-muted">#{entry.id}</span>
    </li>
  );
});

function toDisplay(name: string): string {
  return name
    .split("-")
    .map((part) => (part.length === 0 ? part : part[0].toUpperCase() + part.slice(1)))
    .join(" ");
}
