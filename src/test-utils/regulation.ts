/** Loads a real regulation dataset into the app's regulation store, for tests. */
import { findRegulation, loadRegulation, type RegulationDex } from "@/lib/regulation";
import { setRegulationDex } from "@/lib/regulation/use-regulation-data";

/** M-C by default, so tests don't depend on today's date. */
export async function loadTestRegulation(id = "m-c"): Promise<RegulationDex> {
  const regulation = findRegulation(id);
  if (!regulation) throw new Error(`no dataset for regulation ${id}`);
  const dex = await loadRegulation(regulation);
  setRegulationDex(dex);
  return dex;
}
