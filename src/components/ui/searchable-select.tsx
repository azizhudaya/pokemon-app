"use client";

import {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useDebouncedValue } from "@/components/ui/hooks/use-debounced-value";
import { substringMatch } from "@/lib/search/substring-match";
import { HighlightedText } from "./highlighted-text";

export interface SearchableSelectOption {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
}

interface Props {
  label: string;
  value: string;
  options: ReadonlyArray<SearchableSelectOption>;
  onChange: (value: string) => void;
  placeholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
}

export function SearchableSelect({
  label,
  value,
  options,
  onChange,
  placeholder = "— SEARCH —",
  emptyMessage = "NO RESULTS",
  disabled = false,
}: Props) {
  const id = useId();
  const listboxId = useId();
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

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setHighlightedIndex((i) => Math.min(i + 1, filteredOptions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((i) => Math.max(i - 1, 0));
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

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="label-strong">
        {label}
      </label>
      <div className="relative">
        <div className={`flex items-center border bg-void transition-colors ${open ? "border-accent/60" : "border-hairline"}`}>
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
            onFocus={() => setOpen(true)}
            onBlur={() => window.setTimeout(() => setOpen(false), 120)}
            onKeyDown={handleKey}
            placeholder={placeholder}
            className="mono w-full bg-transparent px-3 py-2 text-sm uppercase tracking-wider text-fg outline-none placeholder:text-fg-muted disabled:text-fg-muted disabled:cursor-not-allowed"
          />
          {value ? (
            <button
              type="button"
              tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { onChange(""); setRawQuery(""); }}
              className="label px-2 text-fg-muted hover:text-alert transition-colors shrink-0"
              aria-label="Clear selection"
            >
              ×
            </button>
          ) : (
            <span className="label mono pointer-events-none px-3 text-fg-muted" aria-hidden>▾</span>
          )}
        </div>

        {open ? (
          <ul
            id={listboxId}
            role="listbox"
            className="absolute z-20 top-full left-0 right-0 mt-1 max-h-60 overflow-auto bg-panel-elev border border-hairline-strong animate-slide-up"
          >
            {filteredOptions.length === 0 ? (
              <li className="mono text-sm px-3 py-2 text-fg-muted">{emptyMessage}</li>
            ) : (
              filteredOptions.map((opt, i) => {
                const matchResult = substringMatch(opt.label, debouncedQuery);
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
                    className={`mono text-sm px-3 py-1.5 cursor-pointer uppercase tracking-wider ${
                      opt.disabled
                        ? "text-fg-muted cursor-not-allowed"
                        : isHighlighted
                        ? "bg-hairline text-accent"
                        : opt.value === value
                        ? "text-accent"
                        : "text-fg-dim"
                    }`}
                  >
                    <HighlightedText text={opt.label} ranges={matchResult.ranges} />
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
