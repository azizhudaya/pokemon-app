import { evsToStatPoints, normalizeSlotForMode, statSystemFor } from "./stat-system";
import type { BaseStats } from "@/types/pokemon";
import type { EVSpread, TeamSlot } from "@/types/team";

const spread = (s: Partial<EVSpread>): EVSpread => ({
  hp: 0, attack: 0, defense: 0, specialAttack: 0, specialDefense: 0, speed: 0, ...s,
});

describe("Champions stat points (0–32 per stat, 66 total)", () => {
  const sp = statSystemFor("champions");

  // Values read off an in-game Pokémon Champions team screen.
  it.each<[string, BaseStats, EVSpread, TeamSlot["nature"], BaseStats]>([
    [
      "Incineroar",
      { hp: 95, attack: 115, defense: 90, specialAttack: 80, specialDefense: 90, speed: 60 },
      spread({ hp: 29, attack: 4, defense: 12, specialDefense: 10, speed: 11 }),
      "Careful",
      { hp: 199, attack: 139, defense: 122, specialAttack: 90, specialDefense: 132, speed: 91 },
    ],
    [
      "Sneasler",
      { hp: 80, attack: 130, defense: 60, specialAttack: 40, specialDefense: 80, speed: 120 },
      spread({ hp: 1, attack: 32, speed: 32 }),
      "Jolly",
      { hp: 156, attack: 182, defense: 80, specialAttack: 54, specialDefense: 100, speed: 189 },
    ],
    [
      "Pelipper",
      { hp: 60, attack: 50, defense: 100, specialAttack: 95, specialDefense: 70, speed: 65 },
      spread({ hp: 1, specialAttack: 32, speed: 32 }),
      "Timid",
      { hp: 136, attack: 63, defense: 120, specialAttack: 147, specialDefense: 90, speed: 128 },
    ],
  ])("matches the game for %s", (_name, base, points, nature, expected) => {
    expect(sp.compute(base, points, nature, 50)).toEqual(expected);
  });

  it("ignores the slot level: Champions battles are always level 50", () => {
    const base = { hp: 60, attack: 50, defense: 100, specialAttack: 95, specialDefense: 70, speed: 65 };
    expect(sp.compute(base, spread({}), "Hardy", 100)).toEqual(sp.compute(base, spread({}), "Hardy", 50));
  });

  it("has the Champions limits", () => {
    expect(sp).toMatchObject({ kind: "sp", perStatMax: 32, totalMax: 66, step: 1, unit: "SP" });
    expect(statSystemFor("sv")).toMatchObject({ kind: "ev", perStatMax: 252, totalMax: 510, step: 4, unit: "EVs" });
  });
});

describe("EV → stat point conversion", () => {
  it("maps 8 EVs to 1 point and 252 to 32", () => {
    expect(evsToStatPoints(spread({ hp: 4, attack: 252, speed: 252 }))).toEqual(spread({ hp: 1, attack: 32, speed: 32 }));
  });

  it("never exceeds 66 points in total", () => {
    const out = evsToStatPoints(spread({ hp: 252, attack: 252, defense: 6 }));
    const total = Object.values(out).reduce((a, b) => a + b, 0);
    expect(total).toBeLessThanOrEqual(66);
  });

  it("converts EV-scale Champions slots and leaves valid ones alone", () => {
    const slot = { evs: spread({ attack: 252, speed: 252, hp: 4 }) } as TeamSlot;
    expect(normalizeSlotForMode(slot, "champions").evs).toEqual(spread({ hp: 1, attack: 32, speed: 32 }));
    const ok = { evs: spread({ attack: 32, speed: 32, hp: 2 }) } as TeamSlot;
    expect(normalizeSlotForMode(ok, "champions")).toBe(ok);
    expect(normalizeSlotForMode(slot, "sv")).toBe(slot);
  });
});
