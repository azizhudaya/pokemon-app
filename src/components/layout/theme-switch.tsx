"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { applyThemePreference, readThemePreference, subscribeToTheme } from "@/lib/theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";

/** The theme actually showing: the pinned choice, else whatever the system says. */
function readResolvedTheme(): "light" | "dark" {
  const preference = readThemePreference();
  if (preference !== "system") return preference;
  return window.matchMedia?.(DARK_QUERY).matches ? "dark" : "light";
}

function subscribe(onChange: () => void): () => void {
  const unsubscribe = subscribeToTheme(onChange);
  const media = window.matchMedia?.(DARK_QUERY);
  media?.addEventListener?.("change", onChange);
  return () => {
    unsubscribe();
    media?.removeEventListener?.("change", onChange);
  };
}

/** One button: shows the current mode's icon, and a press flips to the other mode. */
export function ThemeSwitch() {
  const theme = useSyncExternalStore(subscribe, readResolvedTheme, () => "light" as const);
  const next = theme === "dark" ? "light" : "dark";
  const Icon = theme === "dark" ? Moon : Sun;
  const label = `Switch to ${next} theme`;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => applyThemePreference(next)}
      className="flex size-8 cursor-pointer items-center justify-center rounded-full border border-hairline bg-panel text-fg-muted transition-colors hover:text-fg"
    >
      <Icon size={15} strokeWidth={1.9} aria-hidden />
    </button>
  );
}
