import type { MoveInfo, PokemonType } from "@/types/pokemon";
import { accuracyLabel, describeMove, powerLabel, searchMoves, stepKey } from "./move-search";

const move = (displayName: string, type: PokemonType, extra: Partial<MoveInfo> = {}): MoveInfo => ({
  id: 1,
  name: displayName.toLowerCase().replaceAll(" ", "-"),
  displayName,
  type,
  category: "special",
  power: 80,
  accuracy: 100,
  priority: 0,
  pp: 10,
  shortDesc: "",
  ...extra,
});

// Listed in browsing order: type, then name.
const MOVES = [
  move("Protect", "normal"),
  move("Fire Blast", "fire"),
  move("Fire Punch", "fire"),
  move("Flamethrower", "fire"),
  move("Mystical Fire", "fire"),
  move("Scald", "water", { shortDesc: "30% chance to burn; thaws fire." }),
  move("Wildfire", "grass"),
];

const names = (moves: readonly MoveInfo[]) => moves.map((m) => m.displayName);

describe("searchMoves", () => {
  it("keeps the browsing order without a query", () => {
    expect(searchMoves(MOVES, "  ")).toEqual(MOVES);
  });

  it("ranks name prefix, then name, then type, then effect text", () => {
    expect(names(searchMoves(MOVES, "Fire"))).toEqual([
      "Fire Blast",
      "Fire Punch",
      "Mystical Fire",
      "Wildfire",
      "Flamethrower",
      "Scald",
    ]);
  });

  it("matches a type only by its whole name", () => {
    expect(names(searchMoves(MOVES, "wate"))).toEqual([]);
    expect(names(searchMoves(MOVES, "water"))).toEqual(["Scald"]);
  });

  it("finds nothing for gibberish", () => {
    expect(searchMoves(MOVES, "xyz")).toEqual([]);
  });
});

describe("move values", () => {
  it("shows a dash for no power, and ∞ for an attack that can't miss", () => {
    expect(powerLabel(move("A", "fire", { power: null }))).toBe("—");
    expect(powerLabel(move("A", "fire"))).toBe("80");
    expect(accuracyLabel(move("A", "fire"))).toBe("100");
    expect(accuracyLabel(move("A", "fire", { accuracy: "never-miss" }))).toBe("∞");
    expect(accuracyLabel(move("A", "fire", { accuracy: "never-miss", category: "status" }))).toBe("—");
    expect(accuracyLabel(move("A", "fire", { accuracy: 85, category: "status" }))).toBe("85");
  });

  it("reads a move out in full", () => {
    const heatWave = move("Heat Wave", "fire", {
      power: 95,
      accuracy: 90,
      shortDesc: "Hits both foes, 10% chance to burn.",
    });
    expect(describeMove(heatWave)).toBe(
      "Heat Wave, Fire, Special, power 95, accuracy 90, 10 PP. Hits both foes, 10% chance to burn.",
    );
  });

  it("leaves out values a move doesn't have", () => {
    const swords = move("Swords Dance", "normal", {
      category: "status",
      power: null,
      accuracy: "never-miss",
      shortDesc: "Raises Attack.",
    });
    expect(describeMove(swords)).toBe("Swords Dance, Normal, Status, 10 PP. Raises Attack.");
    expect(describeMove(move("Aerial Ace", "flying", { accuracy: "never-miss" }))).toContain("never misses");
  });
});

describe("stepKey", () => {
  const keys = Array.from({ length: 20 }, (_, i) => `k${i}`);

  it.each([
    ["ArrowDown", "k0", "k1"],
    ["ArrowUp", "k0", "k0"],
    ["ArrowDown", "k19", "k19"],
    ["PageDown", "k1", "k8"],
    ["PageUp", "k10", "k3"],
    ["Home", "k10", "k0"],
    ["End", "k10", "k19"],
  ])("%s from %s lands on %s", (key, from, to) => {
    expect(stepKey(keys, from, key)).toBe(to);
  });

  it("ignores other keys and empty lists", () => {
    expect(stepKey(keys, "k0", "a")).toBeUndefined();
    expect(stepKey([], null, "ArrowDown")).toBeUndefined();
  });
});
