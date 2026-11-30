"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useTeamStore } from "@/store/team-store";
import { useGameMode } from "@/store/game-mode-context";
import { decodeTeam, readShareParam, type DecodeResult } from "@/lib/share/team-codec";
import { ENABLE_SV } from "@/lib/feature-flags";

const MODE_PATH = { champions: "/champions", sv: "/scarlet-violet" } as const;
const MODE_LABEL = { champions: "Champions", sv: "Scarlet / Violet" } as const;

function clearHash() {
  const { pathname, search } = window.location;
  window.history.replaceState(window.history.state, "", pathname + search);
}

/**
 * Offers to load a team from a `#t=…` share link. Never overwrites the
 * visitor's saved team without an explicit click.
 */
export function SharedTeamBanner() {
  const gameMode = useGameMode();
  const loadTeam = useTeamStore((state) => state.loadTeam);

  // Rendered inside ClientOnly, so `window` is available on first render.
  const [shared, setShared] = useState<{ raw: string; result: DecodeResult } | null>(() => {
    const raw = readShareParam(window.location.hash);
    return raw ? { raw, result: decodeTeam(raw) } : null;
  });

  const dismiss = useCallback(() => {
    clearHash();
    setShared(null);
  }, []);

  if (!shared) return null;
  const { result, raw } = shared;

  if (!result.ok) {
    return (
      <Banner tone="alert">
        <span>This share link is broken or from a newer version of the app, so it couldn&apos;t be loaded.</span>
        <BannerButton onClick={dismiss}>Dismiss</BannerButton>
      </Banner>
    );
  }

  const names = result.roster.map((s) => s.nickname || s.speciesName).join(", ");

  if (result.gameMode === "sv" && !ENABLE_SV) {
    return (
      <Banner tone="warn">
        <span>This shared team is for Scarlet &amp; Violet, which isn&apos;t available right now.</span>
        <BannerButton onClick={dismiss}>Dismiss</BannerButton>
      </Banner>
    );
  }

  if (result.gameMode !== gameMode) {
    return (
      <Banner tone="warn">
        <span>
          This shared team is for {MODE_LABEL[result.gameMode]}.
        </span>
        <div className="flex gap-2">
          <Link
            href={`${MODE_PATH[result.gameMode]}/#t=${raw}`}
            className="btn btn-primary"
          >
            Open in {MODE_LABEL[result.gameMode]}
          </Link>
          <BannerButton onClick={dismiss}>Dismiss</BannerButton>
        </div>
      </Banner>
    );
  }

  return (
    <Banner tone="accent">
      <span>
        Someone shared a team with you: <span className="font-medium text-fg">{names}</span>. Loading it replaces your current team.
      </span>
      <div className="flex gap-2">
        <BannerButton
          primary
          onClick={() => {
            loadTeam(result.roster);
            dismiss();
          }}
        >
          Load team
        </BannerButton>
        <BannerButton onClick={dismiss}>Dismiss</BannerButton>
      </div>
    </Banner>
  );
}

function Banner({ tone, children }: { tone: "accent" | "warn" | "alert"; children: React.ReactNode }) {
  const toneClass = {
    accent: "border-fill/40 bg-panel text-fg-dim",
    warn: "border-warn/30 bg-warn/5 text-warn",
    alert: "border-alert/30 bg-alert/5 text-alert",
  }[tone];
  return (
    <div
      role="status"
      className={`lg:col-span-2 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm animate-slide-up ${toneClass}`}
    >
      {children}
    </div>
  );
}

function BannerButton({
  onClick,
  primary,
  children,
}: {
  onClick: () => void;
  primary?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        primary
          ? "btn btn-primary"
          : "btn"
      }
    >
      {children}
    </button>
  );
}
