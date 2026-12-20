"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Ellipsis } from "lucide-react";

export interface TeamAction {
  label: string;
  onSelect: () => void;
  danger?: boolean;
}

interface TeamActionsMenuProps {
  actions: TeamAction[];
  /** The ⋯ button's accessible name. */
  label?: string;
  /** The menu's accessible name. */
  menuLabel?: string;
  /** Replaces the button's look, e.g. for a larger touch target. */
  triggerClassName?: string;
}

/** The ⋯ button that holds secondary actions: the team's on phones, a Pokémon's in its editor. */
export function TeamActionsMenu({
  actions,
  label = "More team actions",
  menuLabel = "Team actions",
  triggerClassName = "btn size-8 px-0",
}: TeamActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const items = () => Array.from(rootRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  // Focus the first item on open; a press outside closes the menu.
  useEffect(() => {
    if (!open) return;
    items()[0]?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const onMenuKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    const move = (to: number) => {
      event.preventDefault();
      list[(to + list.length) % list.length]?.focus();
    };
    if (event.key === "ArrowDown") move(index + 1);
    else if (event.key === "ArrowUp") move(index - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(list.length - 1);
    else if (event.key === "Escape") {
      // Keep the team editor's own Esc handler from also firing.
      event.preventDefault();
      close(true);
    } else if (event.key === "Tab") setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={triggerClassName}
      >
        <Ellipsis size={16} strokeWidth={2} aria-hidden />
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={menuLabel}
          onKeyDown={onMenuKey}
          className="absolute right-0 top-full z-40 mt-1.5 flex min-w-52 flex-col rounded-2xl border border-hairline bg-panel p-1 shadow-[0_12px_32px_rgba(0,0,0,0.16)] animate-slide-up"
        >
          {actions.map(({ label, onSelect, danger }) => (
            <button
              key={label}
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => {
                close(false);
                onSelect();
              }}
              className={`rounded-xl px-3 py-2.5 text-left text-[14px] font-medium outline-none transition-colors hover:bg-void focus-visible:bg-void ${
                danger ? "text-alert" : "text-fg"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
