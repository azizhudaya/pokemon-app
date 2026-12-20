import { POKEMON_TYPES } from "@/types/pokemon";
import { REGULATIONS } from "@/data/champions/regulations";
import {
  findMega,
  findRegulation,
  getActiveRegulation,
  getLegalMoves,
  getMegas,
  getRemovedMoves,
  getSpecies,
  isMegaStone,
  isSpeciesLegal,
  loadRegulation,
  selectableRegulations,
  type RegulationDex,
} from "./index";

const idOf = (dex: RegulationDex, slug: string) => dex.species.find((s) => s.slug === slug)!.id;

describe("getActiveRegulation", () => {
  const on = (y: number, m: number, d: number) => getActiveRegulation(new Date(y, m - 1, d, 12)).id;

  it("switches on the day the next regulation starts", () => {
    expect(on(2026, 6, 17)).toBe("m-b");
    expect(on(2026, 9, 8)).toBe("m-b");
    expect(on(2026, 9, 9)).toBe("m-c");
  });

  it("switches to M-D on its first day", () => {
    expect(on(2026, 12, 1)).toBe("m-c");
    expect(on(2026, 12, 2)).toBe("m-d");
  });

  it("stays on the newest regulation with data after it ends", () => {
    expect(on(2027, 4, 1)).toBe("m-d");
  });

  it("falls back to the oldest regulation before any has started", () => {
    expect(on(2026, 1, 1)).toBe("m-b");
  });

  it("skips an announced regulation that has no data yet", () => {
    const announced = { id: "m-e", label: "Reg M-E", startsOn: "2027-03-03", endsOn: "2027-06-01" };
    expect(getActiveRegulation(new Date(2027, 3, 1), [...REGULATIONS, announced]).id).toBe("m-d");
  });
});

describe("selectableRegulations", () => {
  const ids = (y: number, m: number, d: number) => selectableRegulations(new Date(y, m - 1, d, 12)).map((r) => r.id);

  it("offers M-D first and keeps M-C for tournaments still on it", () => {
    expect(ids(2026, 12, 5)).toEqual(["m-d", "m-c"]);
  });

  it("never offers a retired regulation or one that hasn't started", () => {
    expect(ids(2026, 11, 1)).toEqual(["m-c"]);
  });
});

describe("findRegulation", () => {
  it("finds a regulation with data by id", () => {
    expect(findRegulation("m-c")?.label).toBe("Reg M-C");
    expect(findRegulation("m-z")).toBeUndefined();
    expect(findRegulation(null)).toBeUndefined();
  });
});

describe("regulation dex", () => {
  let dex: RegulationDex;
  beforeAll(async () => {
    dex = await loadRegulation(getActiveRegulation(new Date(2026, 10, 29)));
  });

  it("knows its label", () => {
    expect(dex.info.label).toBe("Reg M-C");
  });

  it("knows which species are legal", () => {
    expect(isSpeciesLegal(dex, 6)).toBe(true);
    expect(isSpeciesLegal(dex, 150)).toBe(false);
    expect(isSpeciesLegal(dex, null)).toBe(false);
  });

  it("gives the app's species shape, with only legal moves", () => {
    const gholdengo = getSpecies(dex, 1000)!;
    expect(gholdengo).toMatchObject({
      id: 1000,
      name: "gholdengo",
      displayName: "Gholdengo",
      dexNo: 1000,
      types: ["steel", "ghost"],
      abilities: [{ name: "good-as-gold", displayName: "Good as Gold", isHidden: false }],
    });
    expect(gholdengo.moves.map((m) => m.name)).toContain("make-it-rain");
    expect(getSpecies(dex, 150)).toBeUndefined();
  });

  it("lists legal moves by type, then name", () => {
    const moves = getLegalMoves(dex, 6);
    const order = (m: (typeof moves)[number]) => POKEMON_TYPES.indexOf(m.type);
    const sorted = [...moves].sort((a, b) => order(a) - order(b) || a.displayName.localeCompare(b.displayName));
    expect(moves.map((m) => m.name)).toEqual(sorted.map((m) => m.name));
    expect(order(moves[0])).toBeLessThan(order(moves[moves.length - 1]));
    expect(moves.find((m) => m.name === "heat-wave")).toMatchObject({
      displayName: "Heat Wave",
      type: "fire",
      category: "special",
      power: 95,
      accuracy: 90,
      pp: 12,
      shortDesc: "10% chance to burn the foe(s).",
    });
    expect(getLegalMoves(dex, 150)).toEqual([]);
  });

  it("lists moves removed by this regulation separately", () => {
    const archaludon = idOf(dex, "archaludon");
    // Mirror Coat is Psychic, Metal Burst is Steel: type order.
    expect(getRemovedMoves(dex, archaludon).map((m) => m.name)).toEqual(["mirror-coat", "metal-burst"]);
    expect(getLegalMoves(dex, archaludon).map((m) => m.name)).not.toContain("metal-burst");
  });

  it("lists a species' Megas and finds one by stone", () => {
    expect(getMegas(dex, 6).map((m) => m.name)).toEqual(["Mega Charizard X", "Mega Charizard Y"]);
    expect(findMega(dex, 6, "charizardite-y")?.ability.slug).toBe("drought");
    expect(findMega(dex, 445, "charizardite-y")).toBeUndefined();
    expect(findMega(dex, null, "charizardite-y")).toBeUndefined();
    expect(getMegas(dex, 1000)).toEqual([]);
  });

  it("recognises Mega Stones", () => {
    expect(isMegaStone(dex, "garchompite")).toBe(true);
    expect(isMegaStone(dex, "life-orb")).toBe(false);
    expect(isMegaStone(dex, null)).toBe(false);
  });
});
