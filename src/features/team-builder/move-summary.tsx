"use client";

import { useMoves } from "@/features/pokemon-data/hooks";
import { computeMoveBadges } from "@/features/move-badges/badges";
import { MoveBadge } from "@/features/move-badges/move-badge";
import { TypeIcon } from "@/components/ui/type-icon";
import { humanizeSlug } from "@/lib/pokeapi/display";

interface MoveSummaryProps {
  moves: readonly (string | null)[];
  ability: string | null;
}

const CATEGORY_LABEL = { physical: "Physical", special: "Special", status: "Status" } as const;

export function MoveSummary({ moves, ability }: MoveSummaryProps) {
  const queries = useMoves(moves);
  const hasAny = moves.some((move) => move);
  if (!hasAny) return null;

  return (
    <div className="flex flex-col gap-2">
      <span className="label">Move details</span>
      <ul className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline">
        {moves.map((name, i) => {
          if (!name) return null;
          const query = queries[i];
          const info = query?.data;
          const badges = info ? computeMoveBadges(info, ability) : [];
          return (
            <li key={i} className="flex items-center gap-2.5 px-3 py-2 text-sm">
              {info ? (
                <TypeIcon type={info.type} size={18} title={`${info.type} type`} />
              ) : (
                <span className="size-[18px] shrink-0 rounded-full bg-void" aria-hidden />
              )}
              <span className="min-w-0 flex-1 truncate font-medium text-fg">{humanizeSlug(name)}</span>
              {badges.map((badge) => (
                <MoveBadge key={`${badge.kind}-${badge.label}`} badge={badge} />
              ))}
              {info ? (
                <span className="w-24 shrink-0 text-right text-caption text-fg-muted">
                  {CATEGORY_LABEL[info.category] ?? info.category}
                  {info.power !== null ? (
                    <>
                      {" "}
                      <span className="mono text-fg">{info.power}</span>
                    </>
                  ) : null}
                </span>
              ) : query?.isLoading ? (
                <span className="text-caption text-fg-muted">Loading…</span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
