"use client";

/**
 * Phone presentation of a dropdown: the options in a bottom sheet, with a
 * search field when the list is long. Picking one slides the sheet away.
 */
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { BottomSheet } from "./bottom-sheet";

/** Phones get sheets instead of popovers; same breakpoint as the move picker. */
export const PHONE_QUERY = "(max-width: 640px)";

/** More options than this and the sheet offers a search field. */
export const SEARCH_THRESHOLD = 8;

interface SelectSheetProps<T> {
  /** Sheet title and the dialog's name. */
  label: string;
  /** Options to show, already filtered by `query`. */
  options: readonly T[];
  /** How many options there are before filtering; decides search and height. */
  totalCount: number;
  getKey: (option: T) => string;
  isSelected: (option: T) => boolean;
  isDisabled?: (option: T) => boolean;
  renderOption: (option: T) => ReactNode;
  onPick: (option: T) => void;
  query: string;
  onQueryChange: (query: string) => void;
  /** Shown when the search leaves nothing. */
  empty: ReactNode;
  onClose: () => void;
}

export function SelectSheet<T>({
  label,
  options,
  totalCount,
  getKey,
  isSelected,
  isDisabled,
  renderOption,
  onPick,
  query,
  onQueryChange,
  empty,
  onClose,
}: SelectSheetProps<T>) {
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const searchable = totalCount > SEARCH_THRESHOLD;

  // Open on the current choice rather than at the top of a long list.
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: "center" });
  }, []);

  const optionAt = (index: number) =>
    listRef.current?.querySelectorAll<HTMLElement>('[role="option"]')[index] ?? null;

  const onSearchKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      optionAt(0)?.focus();
    } else if (event.key === "Escape" && query) {
      // First Escape clears the search; the next one closes the sheet.
      event.preventDefault();
      onQueryChange("");
    }
  };

  return (
    <BottomSheet label={label} heading={label} onClose={onClose} size={searchable ? "tall" : "fit"}>
      {(close) => {
        const pick = (option: T) => {
          if (isDisabled?.(option)) return;
          onPick(option);
          close();
        };
        const onOptionKey = (event: KeyboardEvent<HTMLLIElement>, option: T, index: number) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            pick(option);
          } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            optionAt(index + (event.key === "ArrowDown" ? 1 : -1))?.focus();
          }
        };
        return (
          <>
            {searchable ? (
              <input
                type="search"
                autoComplete="off"
                enterKeyHint="search"
                aria-label={`Search ${label.toLowerCase()}`}
                aria-controls={listId}
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                onKeyDown={onSearchKey}
                placeholder="Search…"
                className="field mx-4 mb-2 h-10 w-auto shrink-0"
              />
            ) : null}
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label={label}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3"
            >
              {options.length === 0 ? (
                <li role="presentation" className="px-3 py-3 text-sm text-fg-muted">
                  {empty}
                </li>
              ) : (
                options.map((option, index) => {
                  const selected = isSelected(option);
                  const disabled = isDisabled?.(option) ?? false;
                  return (
                    <li
                      key={getKey(option)}
                      role="option"
                      tabIndex={disabled ? -1 : 0}
                      aria-selected={selected}
                      aria-disabled={disabled || undefined}
                      onClick={() => pick(option)}
                      onKeyDown={(event) => onOptionKey(event, option, index)}
                      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-3 text-[15px] outline-none focus-visible:bg-void ${
                        disabled
                          ? "cursor-not-allowed text-fg-muted"
                          : selected
                            ? "bg-accent/8 font-medium text-accent"
                            : "text-fg active:bg-void"
                      }`}
                    >
                      {renderOption(option)}
                    </li>
                  );
                })
              )}
            </ul>
          </>
        );
      }}
    </BottomSheet>
  );
}
