"use client";

import { useEffect, useMemo } from "react";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { humanizeSlug } from "@/lib/pokeapi/display";
import type { MoveRef } from "@/types/pokemon";
import { useMoves } from "@/features/pokemon-data/hooks";
import { TypeIcon } from "@/components/ui/type-icon";

interface MoveSelectProps {
  slotIndex: number;
  value: string | null;
  legalMoves: MoveRef[];
  selectedOtherMoves: readonly (string | null)[];
  onChange: (move: string | null) => void;
}

export function MoveSelect({
  slotIndex,
  value,
  legalMoves,
  selectedOtherMoves,
  onChange,
}: MoveSelectProps) {
  const taken = useMemo(
    () => new Set(selectedOtherMoves.filter((m): m is string => Boolean(m))),
    [selectedOtherMoves],
  );

  const available = useMemo(
    () => legalMoves.filter((m) => !taken.has(m.name)),
    [legalMoves, taken],
  );

  useEffect(() => {
    if (available.length === 1 && !value) {
      onChange(available[0].name);
    }
  // stable ref: only re-run when the pool size or current value changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [available.length, value]);

  const options = useMemo(() => {
    const sorted = [...legalMoves].sort((a, b) => a.name.localeCompare(b.name));
    return [
      { value: "", label: "No move" },
      ...sorted.map((move) => ({
        value: move.name,
        label: humanizeSlug(move.name),
        disabled: taken.has(move.name) && move.name !== value,
      })),
    ];
  }, [legalMoves, taken, value]);

  const [moveQuery] = useMoves([value]);
  const moveType = value ? moveQuery?.data?.type : undefined;

  return (
    <SearchableSelect
      label={`Move ${slotIndex + 1}`}
      value={value ?? ""}
      options={options}
      onChange={(next) => onChange(next || null)}
      disabled={legalMoves.length === 0}
      leading={moveType ? <TypeIcon type={moveType} size={18} title={`${moveType} type`} /> : undefined}
    />
  );
}
