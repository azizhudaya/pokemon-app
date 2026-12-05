/**
 * Champions regulation sets, oldest first. Each dataset is its own chunk, so
 * only the active regulation is downloaded. Regenerate the JSON with
 * `npm run gen:champions`.
 */
import type { RegulationData } from "@/lib/regulation/types";

export interface RegulationInfo {
  id: string;
  label: string;
  /** First and last day, `YYYY-MM-DD`. */
  startsOn: string;
  endsOn: string;
  /** Absent while a regulation is announced but its data isn't published. */
  load?: () => Promise<RegulationData>;
  /** No longer played anywhere: kept for saved data, but not offered as a choice. */
  retired?: boolean;
}

async function dataset(
  roster: Promise<{ default: unknown }>,
  moves: Promise<{ default: unknown }>,
): Promise<RegulationData> {
  const [{ default: data }, { default: list }] = await Promise.all([roster, moves]);
  return { ...(data as Omit<RegulationData, "moves">), moves: list as RegulationData["moves"] };
}

export const REGULATIONS: readonly RegulationInfo[] = [
  {
    id: "m-b",
    label: "Reg M-B",
    startsOn: "2026-06-17",
    endsOn: "2026-09-09",
    load: () => dataset(import("./reg-m-b.json"), import("./moves-m-b.json")),
    retired: true,
  },
  {
    id: "m-c",
    label: "Reg M-C",
    startsOn: "2026-09-09",
    endsOn: "2026-12-02",
    load: () => dataset(import("./reg-m-c.json"), import("./moves-m-c.json")),
  },
  {
    id: "m-d",
    label: "Reg M-D",
    startsOn: "2026-12-02",
    endsOn: "2027-03-03",
    load: () => dataset(import("./reg-m-d.json"), import("./moves-m-d.json")),
  },
];
