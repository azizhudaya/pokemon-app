/** Showdown text against the regulation data: saved slugs in, Showdown names out. */
import type { RegulationDex } from "@/lib/regulation";
import { decodeTeam, encodeTeam } from "@/lib/share/team-codec";
import { createEmptySlot } from "@/store/team-store";
import { loadTestRegulation } from "@/test-utils/regulation";
import type { TeamSlot } from "@/types/team";
import { formatShowdownTeam } from "./formatter";
import { parseShowdownTeam } from "./parser";

let dex: RegulationDex;
beforeAll(async () => {
  dex = await loadTestRegulation();
});

const megaCharizard: TeamSlot = {
  ...createEmptySlot(),
  speciesId: 6,
  speciesName: "charizard",
  ability: "blaze",
  item: "charizardite-y",
  megaEvolved: true,
  nature: "Timid",
  moves: ["heat-wave", "will-o-wisp", "u-turn", "protect"],
};

const exported = (slot: TeamSlot) => formatShowdownTeam([slot], "champions", dex);
const imported = (text: string) => parseShowdownTeam(text, dex);

describe("Showdown export with regulation names", () => {
  it("writes Showdown names, with the Mega as its own species", () => {
    const text = exported(megaCharizard);
    expect(text.split("\n")[0]).toBe("Charizard-Mega-Y @ Charizardite Y");
    expect(text).toContain("Ability: Blaze");
    expect(text).toContain("- Will-O-Wisp");
    expect(text).toContain("- U-turn");
  });

  it("writes the base species while not Mega Evolved", () => {
    expect(exported({ ...megaCharizard, megaEvolved: false }).split("\n")[0]).toBe(
      "Charizard @ Charizardite Y",
    );
  });

  it("still writes a readable name for something the regulation lacks", () => {
    const slot = { ...createEmptySlot(), speciesId: 466, speciesName: "electivire", item: "assault-vest" };
    expect(exported(slot)).toBe("Electivire @ Assault Vest");
  });
});

describe("Showdown import with regulation data", () => {
  it("round-trips a Mega slot", () => {
    const { slots, warnings } = imported(exported(megaCharizard));
    expect(warnings).toEqual([]);
    expect(slots[0]).toEqual(megaCharizard);
  });

  it("reads Charizard-Mega-Y as Mega Charizard Y, stone and base ability included", () => {
    const { slots } = imported("Charizard-Mega-Y\nAbility: Drought\n- Heat Wave");
    expect(slots[0]).toMatchObject({
      speciesId: 6,
      speciesName: "charizard",
      item: "charizardite-y",
      megaEvolved: true,
      // Drought is the Mega's ability; the saved base ability gets its default.
      ability: null,
    });
  });

  it("maps Showdown names to the saved ids and slugs", () => {
    const { slots, warnings } = imported(
      "Mum (Indeedee-F) (F) @ King's Rock\nAbility: Psychic Surge\n- Helping Hand",
    );
    expect(warnings).toEqual([]);
    expect(slots[0]).toMatchObject({
      speciesId: dex.species.find((s) => s.slug === "indeedee-female")!.id,
      speciesName: "indeedee-female",
      item: "kings-rock",
      ability: "psychic-surge",
      megaEvolved: false,
      moves: ["helping-hand", null, null, null],
    });
  });

  it("also reads the names this app used to export", () => {
    expect(imported("Indeedee Female").slots[0].speciesName).toBe("indeedee-female");
    expect(imported("Rotom Wash").slots[0].speciesId).toBe(
      dex.species.find((s) => s.slug === "rotom-wash")!.id,
    );
  });

  it("keeps an illegal Pokémon and says so, without dropping its build", () => {
    const { slots, warnings } = imported("Flutter Mane @ Booster Energy\n- Moonblast");
    expect(slots[0]).toMatchObject({
      speciesId: 0,
      speciesName: "flutter-mane",
      item: "booster-energy",
      moves: ["moonblast", null, null, null],
    });
    expect(warnings).toEqual(["Flutter Mane isn't legal in Reg M-C"]);
  });
});

describe("share links", () => {
  it("round-trip a Mega slot", () => {
    const result = decodeTeam(encodeTeam([megaCharizard], "champions"));
    expect(result.ok && result.roster[0]).toEqual(megaCharizard);
  });
});
