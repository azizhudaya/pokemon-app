import type { RegulationDex } from "@/lib/regulation";
import { setRegulationDex } from "@/lib/regulation/use-regulation-data";
import { createEmptySlot } from "@/store/team-store";
import { loadTestRegulation } from "@/test-utils/regulation";
import type { TeamSlot } from "@/types/team";
import { getEffectiveSlot } from "./effective-slot";
import { getCompatibleStones, isCompatible } from "./mega-evolution-map";
import { getMegaForm } from "./mega-forms";

let dex: RegulationDex;
beforeAll(async () => {
  dex = await loadTestRegulation();
});

const effective = (partial: Partial<TeamSlot> & { speciesId: number }, mode: "champions" | "sv" = "champions") =>
  getEffectiveSlot({ ...createEmptySlot(), ...partial }, dex.pokemon.get(partial.speciesId)!, mode);

describe("getEffectiveSlot", () => {
  it("applies the Mega form's types, ability and speed", () => {
    expect(effective({ speciesId: 6, ability: "blaze", item: "charizardite-y", megaEvolved: true })).toEqual({
      speciesId: 6,
      types: ["fire", "flying"],
      ability: "drought",
      speed: 100,
      megaEvolved: true,
    });
    expect(effective({ speciesId: 6, item: "charizardite-x", megaEvolved: true })).toMatchObject({
      types: ["fire", "dragon"],
      ability: "tough-claws",
    });
  });

  it("keeps the base form while not Mega Evolved or in Scarlet & Violet", () => {
    const base = { types: ["fire", "flying"], ability: "blaze", speed: 100, megaEvolved: false };
    const charizard = { speciesId: 6, ability: "blaze", item: "charizardite-y" };
    expect(effective(charizard)).toMatchObject(base);
    expect(effective({ ...charizard, megaEvolved: true }, "sv")).toMatchObject(base);
  });

  it("ignores a stone that belongs to another species", () => {
    expect(effective({ speciesId: 445, item: "charizardite-y", megaEvolved: true })).toMatchObject({
      types: ["dragon", "ground"],
      megaEvolved: false,
    });
  });

  it("uses the regulation's values for Champions Megas", () => {
    expect(effective({ speciesId: 121, item: "starminite", megaEvolved: true })).toMatchObject({
      ability: "huge-power",
      speed: 120,
    });
  });
});

describe("Mega lookups", () => {
  it("lists the stones a species can hold to Mega Evolve", () => {
    expect(getCompatibleStones(6)).toEqual(["charizardite-x", "charizardite-y"]);
    expect(getCompatibleStones(448)).toEqual(["lucarionite", "lucarionite-z"]);
    expect(getCompatibleStones(1000)).toEqual([]);
  });

  it("matches a stone to its species", () => {
    expect(isCompatible("garchompite", 445)).toBe(true);
    expect(isCompatible("garchompite", 6)).toBe(false);
    expect(isCompatible("life-orb", 6)).toBe(false);
  });

  it("returns the Mega form in the shape the app already uses", () => {
    expect(getMegaForm(445, "garchompite")).toMatchObject({
      speciesId: 445,
      megaStoneId: "garchompite",
      name: "Mega Garchomp",
      types: ["dragon", "ground"],
      ability: "sand-force",
      baseStats: { speed: 92 },
    });
    expect(getMegaForm(445, "life-orb")).toBeUndefined();
  });

  it("finds nothing before the regulation has loaded", () => {
    setRegulationDex(null);
    expect(getCompatibleStones(6)).toEqual([]);
    expect(isCompatible("charizardite-y", 6)).toBe(false);
    expect(getMegaForm(6, "charizardite-y")).toBeUndefined();
    setRegulationDex(dex);
  });
});
