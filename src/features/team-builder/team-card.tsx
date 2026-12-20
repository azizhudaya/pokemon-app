"use client";

import { useEffect, useRef, useState } from "react";
import { MoreHorizontal, Plus, Repeat2, Trash2 } from "lucide-react";
import { useTeamStore } from "@/store/team-store";
import { useMoves } from "@/features/pokemon-data/hooks";
import { TypeIcon, typeColorVar, typeTint } from "@/components/ui/type-icon";
import { Sprite } from "@/components/ui/sprite";
import { typeHex } from "@/components/ui/type-color";
import { humanizeSlug } from "@/lib/pokeapi/display";
import { natureMultiplierFor } from "@/lib/stat-calc";
import { statSystemFor } from "@/lib/stat-system";
import type { RosterView } from "@/store/ui-store";
import type { PokemonType, StatKey } from "@/types/pokemon";
import { useDefaultAbility, useSlotDetails } from "./use-slot-details";
import { HiddenNote, WarningIcon } from "./legality";
import { notLegalNote } from "@/lib/regulation";
import { CARD_MOTION, CROSSFADE, GROUP_HOVER_ZOOM } from "@/components/ui/motion";

interface TeamCardProps {
  index: number;
  view: RosterView;
  /** Opens the editor for this slot. */
  onEdit: (index: number) => void;
  /** Opens the Pokémon picker for this slot: to fill it, or to replace its Pokémon. */
  onChoose: (index: number) => void;
}

/** Stat rows laid out like the in-game team screen: two columns of three. */
const STAT_LAYOUT: { key: StatKey; label: string }[] = [
  { key: "hp", label: "HP" },
  { key: "specialAttack", label: "Sp. Atk" },
  { key: "attack", label: "Attack" },
  { key: "specialDefense", label: "Sp. Def" },
  { key: "defense", label: "Defense" },
  { key: "speed", label: "Speed" },
];

export function TeamCard({ index, view, onEdit, onChoose }: TeamCardProps) {
  const details = useSlotDetails(index);
  useDefaultAbility(index);
  const clearSlot = useTeamStore((state) => state.clearSlot);
  const [menuOpen, setMenuOpen] = useState(false);
  const { slot, types, displayName, spriteUrl, issues, regulationLabel } = details;
  /** The regulation's label when a value should be flagged against it. */
  const flag = (flagged: boolean) => (flagged ? regulationLabel : undefined);

  if (slot.speciesId === null) {
    return (
      <button
        type="button"
        onClick={() => onChoose(index)}
        className={`flex min-h-[164px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-3xl border border-dashed border-hairline-strong text-sm font-medium text-fg-muted hover:text-fg ${CARD_MOTION}`}
      >
        <Plus size={16} strokeWidth={2} aria-hidden />
        Add Pokémon
      </button>
    );
  }

  // Type colours for the outline: a Mega's comet, or the still wash on other cards.
  const [first, second] = types;
  const cardColors = first
    ? ({
        "--c1": typeColorVar(first),
        // A single-type Mega uses a lighter tint of its type as the second colour.
        "--c2": second ? typeColorVar(second) : typeTint(first, 45),
      } as React.CSSProperties)
    : undefined;

  return (
    <article
      aria-label={displayName}
      style={cardColors}
      className={`group @container relative flex min-h-[164px] flex-col gap-2 rounded-3xl border p-3 ${details.megaForm ? "card-mega" : "card-wash border-hairline"} ${menuOpen ? "z-20" : ""} ${CARD_MOTION}`}
    >
      <header className="flex items-center gap-3">
        <span
          className={`flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border ${GROUP_HOVER_ZOOM}`}
          style={{ background: typeTint(types[0], 10), borderColor: typeTint(types[0], 30) }}
        >
          <Sprite src={spriteUrl} size={56} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="min-w-0 truncate font-display text-lg font-bold leading-6 tracking-snug text-fg">
              {displayName}
            </h2>
            <span className="flex shrink-0 gap-1">
              {types.map((t) => (
                <TypePill key={t} type={t} />
              ))}
            </span>
            {issues.species && regulationLabel ? (
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-warn/10 px-2 py-0.5 text-[11px] font-semibold text-warn">
                <WarningIcon />
                {notLegalNote(regulationLabel)}
              </span>
            ) : null}
          </div>
          <dl className="flex min-w-0 gap-4 text-caption">
            <Detail term="Ability" value={details.abilityName} flag={flag(issues.ability)} />
            <Detail term="Item" value={details.itemName} flag={flag(issues.item)} />
          </dl>
        </div>
        <CardMenu
          name={displayName}
          open={menuOpen}
          onOpenChange={setMenuOpen}
          onReplace={() => onChoose(index)}
          onRemove={() => {
            if (confirm(`Remove ${displayName} from this team?`)) clearSlot(index);
          }}
        />
      </header>

      <div className="h-px bg-hairline" aria-hidden />

      {/* Crossfade when the Moves / Stats tab changes. */}
      <div key={view} className={CROSSFADE}>
        {view === "moves" ? (
          <MovesFace moves={slot.moves} illegal={issues.moves} regulation={regulationLabel} />
        ) : (
          <StatsFace index={index} />
        )}
      </div>

      {/* Covers the card, so the whole surface opens the editor. */}
      <button
        type="button"
        onClick={() => onEdit(index)}
        aria-label={`Edit ${displayName}`}
        className="absolute inset-0 cursor-pointer touch-manipulation rounded-3xl"
      />
    </article>
  );
}

/**
 * The card's "more" menu: replace or remove the Pokémon. Sits above the
 * card-wide button, so pressing it doesn't open the editor.
 */
function CardMenu({
  name,
  open,
  onOpenChange,
  onReplace,
  onRemove,
}: {
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReplace: () => void;
  onRemove: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onDown = (event: globalThis.PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) onOpenChange(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onOpenChange(false);
        buttonRef.current?.focus();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
        const at = items.indexOf(document.activeElement as HTMLElement);
        const step = event.key === "ArrowDown" ? 1 : -1;
        items[(at + step + items.length) % items.length]?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onOpenChange]);

  const choose = (action: () => void) => {
    onOpenChange(false);
    action();
  };

  const item =
    "flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-sm outline-none hover:bg-void focus-visible:bg-void";

  return (
    <div ref={rootRef} className="relative z-10 -mt-1 -mr-1 shrink-0 self-start">
      <button
        ref={buttonRef}
        type="button"
        aria-label={`More for ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
        className="flex size-9 cursor-pointer touch-manipulation items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-void hover:text-fg aria-expanded:bg-void aria-expanded:text-fg"
      >
        <MoreHorizontal size={18} strokeWidth={2} aria-hidden />
      </button>
      {open ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`${name} actions`}
          className="absolute top-10 right-0 w-48 rounded-xl border border-hairline bg-panel p-1 shadow-[0_12px_32px_rgba(0,0,0,0.12)] animate-slide-up"
        >
          <button type="button" role="menuitem" onClick={() => choose(onReplace)} className={`${item} text-fg`}>
            <Repeat2 size={16} strokeWidth={2} aria-hidden className="text-fg-muted" />
            Replace Pokémon
          </button>
          <button type="button" role="menuitem" onClick={() => choose(onRemove)} className={`${item} text-alert`}>
            <Trash2 size={16} strokeWidth={2} aria-hidden />
            Remove from team
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** `flag` holds the regulation's label when the value isn't allowed in it. */
function Detail({ term, value, flag }: { term: string; value: string | null; flag?: string }) {
  return (
    <div className="flex min-w-0 gap-1.5">
      <dt className="text-fg-muted">{term}</dt>
      <dd
        title={flag && notLegalNote(flag)}
        className={`flex min-w-0 items-center gap-1 font-semibold ${flag ? "text-warn" : "text-fg"}`}
      >
        {flag ? <WarningIcon /> : null}
        <span className="truncate">
          {value ?? "None"}
          {flag ? <HiddenNote regulation={flag} /> : null}
        </span>
      </dd>
    </div>
  );
}

function TypePill({ type }: { type: PokemonType }) {
  const color = typeHex(type);
  return (
    <span
      title={humanizeSlug(type)}
      className="inline-flex h-5 min-w-5 items-center justify-center gap-1 rounded-full px-1 text-[11px] font-semibold @min-[24rem]:pl-1.5 @min-[24rem]:pr-2"
      style={{ background: color, color: "#ffffff" }}
    >
      <TypeIcon type={type} size={11} glyphOn={color} />
      {/* Icon only on narrow cards, so the name keeps its room. */}
      <span className="sr-only @min-[24rem]:not-sr-only">{humanizeSlug(type)}</span>
    </span>
  );
}

function MovesFace({
  moves,
  illegal,
  regulation,
}: {
  moves: readonly (string | null)[];
  illegal: readonly string[];
  regulation?: string;
}) {
  const queries = useMoves(moves);
  return (
    <ul aria-label="Moves" className="grid grid-cols-2 gap-1.5">
      {moves.map((move, i) => {
        const info = move ? queries[i]?.data : undefined;
        const flag = move && illegal.includes(move) ? regulation : undefined;
        const outline = flag ? "border-dashed border-warn bg-warn/5" : info ? "" : "border-dashed border-hairline";
        return (
          <li
            key={i}
            title={flag && notLegalNote(flag)}
            className={`flex h-8 min-w-0 items-center gap-2 rounded-xl border-[1.5px] px-1.5 ${outline}`}
            style={info && !flag ? { borderColor: typeColorVar(info.type) } : undefined}
          >
            {info ? (
              <TypeIcon type={info.type} size={20} title={`${info.type} type`} />
            ) : (
              <span className="size-5 shrink-0 rounded-full bg-void" aria-hidden />
            )}
            <span
              className={`min-w-0 flex-1 truncate text-[13px] @min-[24rem]:text-sm ${move ? "font-semibold text-fg" : "text-fg-muted"}`}
            >
              {move ? (info?.displayName ?? humanizeSlug(move)) : "No move"}
              {flag ? <HiddenNote regulation={flag} /> : null}
            </span>
            {flag ? <WarningIcon /> : null}
          </li>
        );
      })}
    </ul>
  );
}

function StatsFace({ index }: { index: number }) {
  const { slot, gameMode, baseStats, issues, regulationLabel } = useSlotDetails(index);
  if (issues.species) {
    return <p className="text-caption text-fg-muted">No stats: not legal in {regulationLabel}</p>;
  }
  if (!baseStats) return <p className="text-caption text-fg-muted">Loading stats…</p>;
  const system = statSystemFor(gameMode);
  const finals = system.compute(baseStats, slot.evs, slot.nature, slot.level);

  return (
    <dl aria-label={`Stats, with ${system.unit}`} className="grid grid-cols-2 gap-x-4 gap-y-0.5">
      {STAT_LAYOUT.map(({ key, label }) => {
        const mult = key === "hp" ? 1 : natureMultiplierFor(slot.nature, key);
        const points = slot.evs[key];
        return (
          <div key={key} className="flex h-[22px] items-center gap-2 text-caption">
            <dt className="w-[4.25rem] shrink-0 text-fg-dim">
              {label}
              {mult > 1 ? <span className="ml-0.5 text-alert" title="Raised by nature">↑</span> : null}
              {mult < 1 ? <span className="ml-0.5 text-info" title="Lowered by nature">↓</span> : null}
            </dt>
            <dd className="mono w-8 shrink-0 text-right font-medium text-fg">{finals[key]}</dd>
            <dd className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-void" aria-hidden>
              <span
                className="block h-full rounded-full bg-fill"
                style={{ width: `${(points / system.perStatMax) * 100}%` }}
              />
            </dd>
            <dd className="mono w-7 shrink-0 text-right text-fg-muted">{points}</dd>
          </div>
        );
      })}
    </dl>
  );
}
