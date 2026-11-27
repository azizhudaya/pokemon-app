"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useTeamStore } from "@/store/team-store";
import { useGameMode } from "@/store/game-mode-context";
import { decodeTeam, readShareParam, type DecodeResult } from "@/lib/share/team-codec";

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
        <span>This share link is broken or from a newer version, so it couldn&apos;t be loaded.</span>
        <BannerButton onClick={dismiss}>DISMISS</BannerButton>
      </Banner>
    );
  }

  const names = result.roster.map((s) => s.nickname || s.speciesName).join(", ");

  if (result.gameMode !== gameMode) {
    return (
      <Banner tone="warn">
        <span>
          This shared team is for {MODE_LABEL[result.gameMode]}.
        </span>
        <div className="flex gap-2">
          <Link
            href={`${MODE_PATH[result.gameMode]}/#t=${raw}`}
            className="label px-2 py-1 border border-accent/60 text-accent bg-accent/10 hover:bg-accent/20"
          >
            OPEN IN {MODE_LABEL[result.gameMode].toUpperCase()}
          </Link>
          <BannerButton onClick={dismiss}>DISMISS</BannerButton>
        </div>
      </Banner>
    );
  }

  return (
    <Banner tone="accent">
      <span>
        Shared team: <span className="text-fg">{names}</span>. Loading it replaces your current team.
      </span>
      <div className="flex gap-2">
        <BannerButton
          primary
          onClick={() => {
            loadTeam(result.roster);
            dismiss();
          }}
        >
          LOAD TEAM
        </BannerButton>
        <BannerButton onClick={dismiss}>DISMISS</BannerButton>
      </div>
    </Banner>
  );
}

function Banner({ tone, children }: { tone: "accent" | "warn" | "alert"; children: React.ReactNode }) {
  const toneClass = {
    accent: "border-accent/50 bg-accent/10 text-fg-dim",
    warn: "border-warn/50 bg-warn/10 text-warn",
    alert: "border-alert/50 bg-alert/10 text-alert",
  }[tone];
  return (
    <div
      role="status"
      className={`lg:col-span-2 flex items-center justify-between gap-3 flex-wrap border px-3 py-2 mono text-[12px] ${toneClass}`}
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
          ? "label px-2 py-1 border border-accent/60 text-accent bg-accent/10 hover:bg-accent/20"
          : "label px-2 py-1 border border-hairline text-fg-dim hover:text-fg"
      }
    >
      {children}
    </button>
  );
}
