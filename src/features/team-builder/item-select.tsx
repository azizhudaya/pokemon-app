"use client";

import { useMemo } from "react";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { CHAMPIONS_ITEMS } from "@/lib/game-mode/champions-items";
import { SV_ITEMS } from "@/lib/game-mode/sv-items";
import { getCompatibleStones } from "@/lib/game-mode/mega-evolution-map";
import { useGameMode } from "@/store/game-mode-context";
import type { GameItem } from "@/lib/game-mode/types";

interface ItemSelectProps {
  value: string | null;
  speciesId?: number | null;
  onChange: (name: string | null) => void;
}

function toOptions(items: ReadonlyArray<GameItem>) {
  return items.map((item) => ({
    value: item.id,
    label: item.displayName,
    group: item.category,
  }));
}

export function ItemSelect({ value, speciesId, onChange }: ItemSelectProps) {
  const gameMode = useGameMode();

  const options = useMemo(() => {
    const items = gameMode === "champions" ? CHAMPIONS_ITEMS : SV_ITEMS;
    const compatibleStones =
      speciesId != null ? new Set(getCompatibleStones(speciesId)) : new Set<string>();

    const seen = new Set<string>();
    const deduped = items.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      if (item.category === "mega-stone") return compatibleStones.has(item.id);
      return true;
    });
    return [
      { value: "", label: "— None —" },
      ...toOptions(deduped),
    ];
  }, [gameMode, speciesId]);

  return (
    <SearchableSelect
      label="ITEM"
      value={value ?? ""}
      options={options}
      onChange={(next) => onChange(next || null)}
    />
  );
}
