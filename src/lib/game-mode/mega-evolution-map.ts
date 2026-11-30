import { findMega, getMegas } from "@/lib/regulation";
import { getLoadedRegulation } from "@/lib/regulation/use-regulation-data";

/** Mega Stones this species can use in the active regulation. */
export function getCompatibleStones(speciesId: number): string[] {
  const dex = getLoadedRegulation();
  return dex ? getMegas(dex, speciesId).map((mega) => mega.stone) : [];
}

export function isCompatible(stoneId: string, speciesId: number): boolean {
  const dex = getLoadedRegulation();
  return dex !== null && findMega(dex, speciesId, stoneId) !== undefined;
}
