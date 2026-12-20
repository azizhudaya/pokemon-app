/**
 * Colour theme. "system" follows prefers-color-scheme; "light" and "dark" pin
 * it with data-theme on <html>, which globals.css reads. Only a pinned choice
 * is stored, so a fresh visit follows the system.
 */
export type ThemePreference = "system" | "light" | "dark";

export const THEME_STORAGE_KEY = "vgc-analyzer:theme";
const CHANGE_EVENT = "vgc-analyzer:theme-change";

function isPinned(value: unknown): value is "light" | "dark" {
  return value === "light" || value === "dark";
}

export function readThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isPinned(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

export function applyThemePreference(preference: ThemePreference) {
  const root = document.documentElement;
  if (preference === "system") delete root.dataset.theme;
  else root.dataset.theme = preference;
  try {
    if (preference === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Private mode or blocked storage: the choice lasts for this visit only.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeToTheme(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    // Another tab changed it: follow along.
    const next = isPinned(event.newValue) ? event.newValue : "system";
    if (next === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = next;
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * Runs in <head> before the page paints, so a pinned theme never flashes the
 * other one first. Kept tiny and dependency-free; mirrors readThemePreference.
 */
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
