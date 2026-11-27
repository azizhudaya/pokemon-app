"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTeamStore } from "@/store/team-store";
import { useGameMode } from "@/store/game-mode-context";
import { buildShareUrl, encodeTeam } from "@/lib/share/team-codec";
import { shortenUrl, SIGN_IN_URL, type ShortenResult } from "@/lib/share/shortener";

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
  const { copied, copy } = useCopy();
  const [shorten, setShorten] = useState<ShortenState>({ status: "idle" });

  const longUrl = useMemo(() => {
    if (!open) return null;
    const encoded = encodeTeam(roster, gameMode);
    if (!encoded) return null;
    return buildShareUrl(window.location.origin, window.location.pathname, encoded);
  }, [open, roster, gameMode]);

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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="panel max-w-2xl w-full max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="panel-header">
          <span className="label-strong">SHARE TEAM</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="label text-fg-muted hover:text-alert"
          >
            ESC / ×
          </button>
        </header>

        {longUrl === null ? (
          <p className="p-4 mono text-[13px] text-fg-muted">
            Add at least one Pokémon to share this team.
          </p>
        ) : (
          <div className="p-4 flex flex-col gap-4 min-h-0">
            <div className="flex flex-col gap-2">
              <label htmlFor="share-long-url" className="label text-fg-muted">
                TEAM LINK
              </label>
              <textarea
                id="share-long-url"
                readOnly
                value={longUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="mono text-[12px] text-fg-dim bg-void border border-hairline p-3 w-full h-24 resize-none break-all"
              />
              <p className="mono text-[11px] text-fg-muted">
                The team lives in the link itself. Nothing is uploaded.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleShorten}
                  disabled={shorten.status === "loading"}
                  className="label px-3 py-2 border border-hairline text-fg-dim hover:text-accent hover:border-accent/60 disabled:opacity-50"
                >
                  {shorten.status === "loading" ? "SHORTENING…" : "SHORTEN WITH AFHS.MY.ID"}
                </button>
                <button
                  type="button"
                  onClick={() => copy("long", longUrl)}
                  className="label px-3 py-2 border border-accent/60 text-accent bg-accent/10 hover:bg-accent/20"
                >
                  {copied === "long" ? "COPIED" : "COPY LINK"}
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
        <div className="flex items-center justify-between gap-3 border border-accent/40 bg-accent/5 px-3 py-2">
          <a
            href={state.shortUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mono text-[14px] text-accent break-all"
          >
            {state.shortUrl}
          </a>
          <button
            type="button"
            onClick={() => onCopy("short", state.shortUrl)}
            className="label px-3 py-1.5 border border-accent/60 text-accent bg-accent/10 hover:bg-accent/20 shrink-0"
          >
            {copied ? "COPIED" : "COPY"}
          </button>
        </div>
      );
    case "signed-out":
      return (
        <p role="status" className="mono text-[12px] text-warn">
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
        <p role="status" className="mono text-[12px] text-fg-muted">
          The shortener isn&apos;t reachable from here. The long link above still works.
        </p>
      );
    case "error":
      return (
        <p role="alert" className="mono text-[12px] text-alert">
          {state.message}
        </p>
      );
    default:
      return null;
  }
}
