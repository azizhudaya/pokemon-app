export function migrateV1TeamToV2(): void {
  if (typeof window === "undefined") return;
  try {
    const legacy = localStorage.getItem("vgc-analyzer:team");
    const newSv = localStorage.getItem("vgc-analyzer:team:sv");
    if (legacy && !newSv) {
      localStorage.setItem("vgc-analyzer:team:sv", legacy);
      localStorage.removeItem("vgc-analyzer:team");
    }
  } catch {
    // localStorage unavailable (private browsing restriction) — safe to skip
  }
}
