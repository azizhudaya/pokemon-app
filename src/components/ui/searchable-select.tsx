"use client";

import {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useDebouncedValue } from "@/components/ui/hooks/use-debounced-value";
import { useMediaQuery } from "@/components/ui/hooks/use-media-query";
import { PHONE_QUERY, SelectSheet } from "./select-sheet";
import { substringMatch } from "@/lib/search/substring-match";
import { HighlightedText } from "./highlighted-text";
import { ChevronDown, X } from "lucide-react";

export interface SearchableSelectOption {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
  /** A second, quieter line under the label, e.g. what an ability does. */
  hint?: string;
}

/** Label plus optional hint, as one option row shows it. */
function OptionText({ option, query }: { option: SearchableSelectOption; query: string }) {
  const label = <HighlightedText text={option.label} ranges={substringMatch(option.label, query).ranges} />;
  if (!option.hint) return label;
  return (
    <span className="flex min-w-0 flex-col py-1">
      <span>{label}</span>
      <span className="text-caption font-normal leading-snug text-fg-muted">{option.hint}</span>
    </span>
  );
}

interface Props {
  label: string;
  value: string;
  options: ReadonlyArray<SearchableSelectOption>;
  onChange: (value: string) => void;
  placeholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  /** Shown inside the field before the text, e.g. a type icon. */
  leading?: React.ReactNode;
  /** Show the × that empties the field. Off for values that must always be set. */
  clearable?: boolean;
}

export function SearchableSelect({
  label,
  value,
  options,
  onChange,
  placeholder = "Search",
  emptyMessage = "No matches",
  disabled = false,
  leading,
  clearable = true,
}: Props) {
  const id = useId();
  const listboxId = useId();
  const labelId = useId();
  const valueId = useId();
  const phone = useMediaQuery(PHONE_QUERY);
  const [sheetOpen, setSheetOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [rawQuery, setRawQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const debouncedQuery = useDebouncedValue(rawQuery, 300);

  const filteredOptions = useMemo(() => {
    if (!debouncedQuery) return options;
    return options.filter((opt) => substringMatch(opt.label, debouncedQuery).matches);
  }, [options, debouncedQuery]);

  const [trackedQuery, setTrackedQuery] = useState(debouncedQuery);
  if (trackedQuery !== debouncedQuery) {
    setTrackedQuery(debouncedQuery);
    setHighlightedIndex(0);
  }

  const selectedLabel = options.find((o) => o.value === value)?.label ?? "";

  const handleSelect = useCallback(
    (optValue: string) => {
      onChange(optValue);
      setRawQuery("");
      setOpen(false);
      inputRef.current?.blur();
    },
    [onChange],
  );

  // Only keyboard moves scroll the list; scrolling on hover would make it creep.
  const moveHighlight = (next: number) => {
    setHighlightedIndex(next);
    document.getElementById(`${listboxId}-opt-${next}`)?.scrollIntoView({ block: "nearest" });
  };

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      moveHighlight(Math.max(Math.min(highlightedIndex + 1, filteredOptions.length - 1), 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveHighlight(Math.max(highlightedIndex - 1, 0));
    } else if (e.key === "Enter") {
      if (filteredOptions[highlightedIndex]) {
        e.preventDefault();
        handleSelect(filteredOptions[highlightedIndex].value);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      setRawQuery("");
      inputRef.current?.blur();
    }
  };

  if (phone) {
    // Phones: the field is a button that opens the options in a bottom sheet.
    return (
      <div className="flex flex-col gap-1.5">
        <span id={labelId} className="label">
          {label}
        </span>
        <div className="field flex items-center gap-1 p-0">
          <button
            type="button"
            id={id}
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            aria-labelledby={`${labelId} ${valueId}`}
            disabled={disabled}
            onClick={() => setSheetOpen(true)}
            className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 px-3 text-left text-sm disabled:cursor-not-allowed"
          >
            {leading ? <span className="flex shrink-0">{leading}</span> : null}
            <span id={valueId} className={`truncate ${selectedLabel ? "text-fg" : "text-fg-muted"}`}>
              {selectedLabel || `Choose ${label.toLowerCase()}`}
            </span>
          </button>
          {value && clearable ? (
            <button
              type="button"
              onClick={() => onChange("")}
              className="mr-1 flex size-9 shrink-0 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-hairline hover:text-fg"
              aria-label={`Clear ${label}`}
            >
              <X size={16} strokeWidth={2} aria-hidden />
            </button>
          ) : (
            <ChevronDown size={16} strokeWidth={1.75} className="pointer-events-none mr-3 shrink-0 text-fg-muted" aria-hidden />
          )}
        </div>
        {sheetOpen ? (
          <SelectSheet
            label={label}
            options={filteredOptions}
            totalCount={options.length}
            getKey={(opt) => opt.value || "empty"}
            isSelected={(opt) => opt.value === value}
            isDisabled={(opt) => Boolean(opt.disabled)}
            renderOption={(opt) => <OptionText option={opt} query={debouncedQuery} />}
            onPick={(opt) => onChange(opt.value)}
            query={rawQuery}
            onQueryChange={setRawQuery}
            empty={emptyMessage}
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
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <div className="field flex items-center gap-1 p-0">
          {leading && !open ? <span className="flex shrink-0 pl-2.5">{leading}</span> : null}
          <input
            ref={inputRef}
            id={id}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={
              open && filteredOptions[highlightedIndex]
                ? `${listboxId}-opt-${highlightedIndex}`
                : undefined
            }
            disabled={disabled}
            value={open ? rawQuery : rawQuery || selectedLabel}
            onChange={(e) => {
              setRawQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => {
              setHighlightedIndex(0);
              setOpen(true);
            }}
            onBlur={() => window.setTimeout(() => setOpen(false), 120)}
            onKeyDown={handleKey}
            placeholder={placeholder}
            className="w-full bg-transparent px-3 py-2 text-sm text-fg outline-none placeholder:text-fg-muted disabled:text-fg-muted disabled:cursor-not-allowed"
          />
          {value && clearable ? (
            <button
              type="button"
              tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { onChange(""); setRawQuery(""); }}
              className="mr-1.5 flex size-6 shrink-0 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-hairline hover:text-fg"
              aria-label={`Clear ${label}`}
            >
              <X size={14} strokeWidth={2} aria-hidden />
            </button>
          ) : (
            <ChevronDown size={16} strokeWidth={1.75} className="pointer-events-none mr-2.5 shrink-0 text-fg-muted" aria-hidden />
          )}
        </div>

        {open ? (
          <ul
            id={listboxId}
            role="listbox"
            // Pressing an option or dragging the scrollbar must not blur the input.
            onMouseDown={(e) => e.preventDefault()}
            className="absolute z-20 top-full left-0 right-0 mt-1.5 max-h-60 overflow-auto rounded-xl border border-hairline bg-panel p-1 shadow-[0_12px_32px_rgba(0,0,0,0.08)] animate-slide-up"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2 text-sm text-fg-muted">{emptyMessage}</li>
            ) : (
              filteredOptions.map((opt, i) => {
                const isHighlighted = i === highlightedIndex;
                return (
                  <li
                    key={opt.value || `empty-${i}`}
                    id={`${listboxId}-opt-${i}`}
                    role="option"
                    aria-selected={opt.value === value}
                    aria-disabled={opt.disabled}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => !opt.disabled && handleSelect(opt.value)}
                    onMouseEnter={() => setHighlightedIndex(i)}
                    className={`rounded-lg px-2.5 py-1.5 text-sm cursor-pointer ${
                      opt.disabled
                        ? "text-fg-muted cursor-not-allowed"
                        : isHighlighted
                        ? "bg-void text-fg"
                        : opt.value === value
                        ? "font-medium text-accent"
                        : "text-fg-dim"
                    }`}
                  >
                    <OptionText option={opt} query={debouncedQuery} />
                  </li>
                );
              })
            )}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
