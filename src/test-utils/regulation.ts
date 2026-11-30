/** Loads the real M-C dataset into the app's regulation store, for tests. */
import { REGULATIONS } from "@/data/champions/regulations";
import { getActiveRegulation, loadRegulation, type RegulationDex } from "@/lib/regulation";
import { setRegulationDex } from "@/lib/regulation/use-regulation-data";

/** A day inside Regulation M-C, so tests don't depend on today's date. */
const MC_DAY = new Date(2026, 10, 29);

export async function loadTestRegulation(): Promise<RegulationDex> {
  const dex = await loadRegulation(getActiveRegulation(MC_DAY, REGULATIONS));
  setRegulationDex(dex);
  return dex;
}
