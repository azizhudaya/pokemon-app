"use client";

import { memo, useCallback, useId, useMemo, useRef, useState } from "react";
import { CircleCheck } from "lucide-react";
import {
  usePickerEntries,
  useRegulationLabel,
  type PickerEntry,
} from "@/features/pokemon-data/hooks";
import { useDebouncedValue } from "@/components/ui/hooks/use-debounced-value";
import { useMediaQuery } from "@/components/ui/hooks/use-media-query";
import { useModalDialog } from "@/components/ui/hooks/use-modal-dialog";
import { PHONE_QUERY, SelectSheet } from "@/components/ui/select-sheet";
import { CloseButton } from "@/components/ui/close-button";

export interface PickedPokemon {
  id: number;
  name: string;
  /** Set when a Mega row was picked, or the slot is Mega Evolved. */
  megaStone?: string;
}

interface PokemonPickerDialogProps {
  /** Dialog title, e.g. "Add a Pokémon" or "Replace Garchomp". */
  title: string;
  /** The slot's Pokémon now, marked in the list. */
  current: PickedPokemon | null;
  /**
   * Pokédex numbers already on the team in other slots. Those rows stay in the
   * list but can't be picked: a team can't hold the same species twice.
   */
  taken?: ReadonlySet<number>;
  onPick: (picked: PickedPokemon) => void;
  onClose: () => void;
}

const keyOf = (value: PickedPokemon | null) =>
  value ? (value.megaStone ? `${value.id}:${value.megaStone}` : String(value.id)) : null;

/** Why a row can't be picked: the team already has it. */
const TAKEN_NOTE = "Already on your team";

/**
 * An icon for a row the team already has. The reason is a tooltip that shows
 * when the row is hovered (a `group/row` ancestor), or the icon itself where
 * there is no such row. It stays in the page at all times, so screen readers
 * read it.
 */
function TakenMark() {
  return (
    <span className="group/mark relative flex shrink-0 items-center text-fg-muted">
      <CircleCheck size={15} strokeWidth={2} aria-hidden />
      <span className="pointer-events-none absolute top-1/2 right-full z-10 mr-2 -translate-y-1/2 rounded-md bg-fg px-2 py-1 text-caption font-medium whitespace-nowrap text-canvas opacity-0 shadow-md transition-opacity duration-150 group-hover/mark:opacity-100 group-hover/row:opacity-100 motion-reduce:transition-none">
        {TAKEN_NOTE}
      </span>
    </span>
  );
}

const toPicked = ({ id, name, megaStone }: PickerEntry): PickedPokemon => ({
  id,
  name,
  ...(megaStone ? { megaStone } : {}),
});

/** Every legal species and Mega, filtered by name. */
function usePokemonSearch(delay: number) {
  const { entries, isLoading, isError } = usePickerEntries();
  const regulationLabel = useRegulationLabel();
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query, delay);
  const normalized = debounced.trim().toLowerCase();
  const results = useMemo(() => {
    if (!normalized) return entries;
    return entries.filter(
      (entry) => entry.name.includes(normalized) || entry.displayName.toLowerCase().includes(normalized),
    );
  }, [entries, normalized]);
  const empty = `No Pokémon${regulationLabel ? ` in ${regulationLabel}` : ""} match "${debounced.trim()}"`;
  return { entries, results, query, setQuery, debounced, empty, isLoading, isError };
}

/**
 * Where a Pokémon is chosen for a slot: a bottom sheet on phones, a dialog
 * with a search field elsewhere. The editor itself can't change the species.
 */
export function PokemonPickerDialog(props: PokemonPickerDialogProps) {
  const phone = useMediaQuery(PHONE_QUERY);
  return phone ? <PickerSheet {...props} /> : <PickerModal {...props} />;
}

function PickerSheet({ title, current, taken, onPick, onClose }: PokemonPickerDialogProps) {
  const search = usePokemonSearch(150);
  const selectedKey = keyOf(current);
  const isTaken = (entry: PickerEntry) => taken?.has(entry.dexNo) ?? false;
  return (
    <SelectSheet
      label={title}
      options={search.results}
      totalCount={search.entries.length}
      getKey={(entry) => entry.key}
      isSelected={(entry) => entry.key === selectedKey}
      isDisabled={isTaken}
      renderOption={(entry) => (
        <>
          <span className="min-w-0 flex-1 truncate">{entry.displayName}</span>
          {isTaken(entry) ? <TakenMark /> : null}
          <span className="mono text-caption text-fg-muted">#{entry.dexNo}</span>
        </>
      )}
      onPick={(entry) => onPick(toPicked(entry))}
      query={search.query}
      onQueryChange={search.setQuery}
      empty={search.empty}
      onClose={onClose}
    />
  );
}

function PickerModal({ title, current, taken, onPick, onClose }: PokemonPickerDialogProps) {
  const search = usePokemonSearch(150);
  const { results } = search;
  const selectedKey = keyOf(current);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const titleId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  useModalDialog(panelRef, onClose, inputRef);

  // A new search starts the highlight at the top again.
  const [trackedQuery, setTrackedQuery] = useState(search.debounced);
  if (trackedQuery !== search.debounced) {
    setTrackedQuery(search.debounced);
    setActiveIndex(0);
  }

  const moveActive = (next: number) => {
    setActiveIndex(next);
    document.getElementById(`${listboxId}-opt-${next}`)?.scrollIntoView({ block: "nearest" });
  };

  const isTaken = useCallback((entry: PickerEntry) => taken?.has(entry.dexNo) ?? false, [taken]);
  const pick = useCallback(
    (entry: PickerEntry) => {
      if (!isTaken(entry)) onPick(toPicked(entry));
    },
    [isTaken, onPick],
  );

  const onKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(Math.max(Math.min(activeIndex + 1, results.length - 1), 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(Math.max(activeIndex - 1, 0));
    } else if (event.key === "Enter" && results[activeIndex]) {
      event.preventDefault();
      pick(results[activeIndex]);
    } else if (event.key === "Escape" && search.query) {
      // First Escape clears the search; the next one closes.
      event.preventDefault();
      search.setQuery("");
    }
  };

  const placeholder = search.isLoading
    ? "Loading Pokédex…"
    : search.isError
      ? "Pokédex unavailable"
      : "Search by name";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-start justify-center bg-fg/25 p-4 pt-[12vh] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="panel flex max-h-[70vh] w-full max-w-md flex-col overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.18)] outline-none animate-slide-up"
      >
        <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-2">
          <h2 id={titleId} className="text-feature font-semibold tracking-snug text-fg">
            {title}
          </h2>
          <CloseButton onClick={onClose} />
        </header>
        <div className="px-5 pb-3">
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            autoComplete="off"
            aria-label="Pokémon search"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={results[activeIndex] ? `${listboxId}-opt-${activeIndex}` : undefined}
            value={search.query}
            onChange={(event) => search.setQuery(event.target.value)}
            onKeyDown={onKey}
            disabled={search.isLoading || search.isError}
            placeholder={placeholder}
            className="field h-10"
          />
        </div>
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Pokémon"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-hairline p-1.5"
        >
          {results.length === 0 && !search.isLoading ? (
            <li role="presentation" className="px-2.5 py-2 text-sm text-fg-muted">
              {search.empty}
            </li>
          ) : null}
          {results.map((entry, i) => (
            <PickerOption
              key={entry.key}
              id={`${listboxId}-opt-${i}`}
              index={i}
              entry={entry}
              active={i === activeIndex}
              current={entry.key === selectedKey}
              taken={isTaken(entry)}
              onPick={pick}
              onHover={setActiveIndex}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

interface PickerOptionProps {
  id: string;
  index: number;
  entry: PickerEntry;
  active: boolean;
  current: boolean;
  /** The team already has this Pokémon: shown, not pickable. */
  taken: boolean;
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
  current,
  taken,
  onPick,
  onHover,
}: PickerOptionProps) {
  return (
    <li
      id={id}
      role="option"
      aria-selected={active}
      aria-current={current || undefined}
      aria-disabled={taken || undefined}
      onClick={() => onPick(entry)}
      onMouseEnter={() => onHover(index)}
      className={`group/row flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm ${
        taken ? "cursor-default text-fg-muted" : "cursor-pointer"
      } ${active && !taken ? "bg-void text-fg" : current ? "text-accent" : taken ? "" : "text-fg-dim"}`}
    >
      <span>
        {entry.displayName}
        {current ? <span className="ml-2 text-caption text-fg-muted">Current</span> : null}
      </span>
      <span className="flex items-center gap-2">
        {taken ? <TakenMark /> : null}
        <span className="mono text-caption text-fg-muted">#{entry.dexNo}</span>
      </span>
    </li>
  );
});
