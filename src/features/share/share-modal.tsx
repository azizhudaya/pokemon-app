"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTeamStore } from "@/store/team-store";
import { useGameMode } from "@/store/game-mode-context";
import { buildShareUrl, encodeTeam } from "@/lib/share/team-codec";
import { useRegulationData } from "@/lib/regulation/use-regulation-data";
import { shortenUrl, SIGN_IN_URL, type ShortenResult } from "@/lib/share/shortener";
import { CloseButton } from "@/components/ui/close-button";

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
}

type ShortenState = { status: "idle" } | { status: "loading" } | ShortenResult;

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = useCallback(async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1200);
    } catch {
      setCopied(null);
    }
  }, []);
  return { copied, copy };
}

export function ShareModal({ open, onClose }: ShareModalProps) {
  const roster = useTeamStore((state) => state.roster);
  const gameMode = useGameMode();
  const loadedRegulation = useRegulationData().dex?.info.id;
  const regulationId = gameMode === "champions" ? loadedRegulation : undefined;
  const { copied, copy } = useCopy();
  const [shorten, setShorten] = useState<ShortenState>({ status: "idle" });

  const longUrl = useMemo(() => {
    if (!open) return null;
    const encoded = encodeTeam(roster, gameMode);
    if (!encoded) return null;
    return buildShareUrl(window.location.origin, window.location.pathname, encoded, regulationId);
  }, [open, roster, gameMode, regulationId]);

  // A changed team invalidates a previously shortened link.
  const [trackedUrl, setTrackedUrl] = useState(longUrl);
  if (trackedUrl !== longUrl) {
    setTrackedUrl(longUrl);
    setShorten({ status: "idle" });
  }

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  const handleShorten = useCallback(async () => {
    if (!longUrl) return;
    setShorten({ status: "loading" });
    setShorten(await shortenUrl(longUrl));
  }, [longUrl]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share team"
      className="fixed inset-0 z-50 flex items-center justify-center bg-fg/25 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="panel flex max-h-[85vh] w-full max-w-xl flex-col shadow-[0_24px_64px_rgba(0,0,0,0.18)] animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="panel-header pt-5">
          <div>
            <h2 className="label-strong">Share team</h2>
            <p className="text-caption text-fg-muted">The team lives in the link itself. Nothing is uploaded.</p>
          </div>
          <CloseButton onClick={onClose} />
        </header>

        {longUrl === null ? (
          <p className="px-5 pb-5 text-sm text-fg-muted">
            Add at least one Pokémon to share this team.
          </p>
        ) : (
          <div className="flex min-h-0 flex-col gap-4 px-5 pb-5 pt-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="share-long-url" className="label">
                Team link
              </label>
              <textarea
                id="share-long-url"
                readOnly
                value={longUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="field mono h-24 resize-none break-all p-3 text-[12px] text-fg-dim"
              />
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={handleShorten}
                  disabled={shorten.status === "loading"}
                  className="btn"
                >
                  {shorten.status === "loading" ? "Shortening…" : "Get a short link"}
                </button>
                <button type="button" onClick={() => copy("long", longUrl)} className="btn btn-primary">
                  {copied === "long" ? "Copied" : "Copy link"}
                </button>
              </div>
            </div>

            <ShortenStatus state={shorten} copied={copied === "short"} onCopy={copy} />
          </div>
        )}
      </div>
    </div>
  );
}

function ShortenStatus({
  state,
  copied,
  onCopy,
}: {
  state: ShortenState;
  copied: boolean;
  onCopy: (key: string, text: string) => void;
}) {
  switch (state.status) {
    case "ok":
      return (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-accent/5 px-3 py-2.5">
          <a
            href={state.shortUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-body font-medium text-accent"
          >
            {state.shortUrl}
          </a>
          <button type="button" onClick={() => onCopy("short", state.shortUrl)} className="btn btn-primary shrink-0">
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      );
    case "signed-out":
      return (
        <p role="status" className="rounded-xl bg-warn/5 px-3 py-2.5 text-sm text-warn">
          Short links need an afhs.my.id account.{" "}
          <a
            href={SIGN_IN_URL}
            target="_blank"
            rel="noopener"
            className="underline hover:text-accent"
          >
            Sign in with Google
          </a>{" "}
          in a new tab, then press Shorten again.
        </p>
      );
    case "unavailable":
      return (
        <p role="status" className="rounded-xl bg-void px-3 py-2.5 text-sm text-fg-muted">
          The shortener isn&apos;t reachable from here. The long link above still works.
        </p>
      );
    case "error":
      return (
        <p role="alert" className="rounded-xl bg-alert/5 px-3 py-2.5 text-sm text-alert">
          {state.message}
        </p>
      );
    default:
      return null;
  }
}
