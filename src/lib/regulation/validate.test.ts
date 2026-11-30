import { CHAMPIONS_TEMPLATES } from "@/data/templates/champions-templates";
import { createEmptySlot } from "@/store/team-store";
import { loadTestRegulation } from "@/test-utils/regulation";
import type { TeamSlot } from "@/types/team";
import type { RegulationDex } from "./index";
import { reconcileSlot, validateSlot } from "./validate";

let dex: RegulationDex;
beforeAll(async () => {
  dex = await loadTestRegulation();
});

const slot = (partial: Partial<TeamSlot>): TeamSlot => ({ ...createEmptySlot(), ...partial });
const moves = (...picked: string[]) => [0, 1, 2, 3].map((i) => picked[i] ?? null);
const clean = { species: false, ability: false, item: false, moves: [], any: false };

describe("validateSlot", () => {
  it("passes an empty slot and a legal one", () => {
    expect(validateSlot(dex, createEmptySlot())).toEqual(clean);
    const garchomp = slot({
      speciesId: 445,
      ability: "rough-skin",
      item: "life-orb",
      moves: moves("earthquake"),
    });
    expect(validateSlot(dex, garchomp)).toEqual(clean);
  });

  it("flags an illegal species, leaving its moves and ability unjudged", () => {
    const electivire = slot({
      speciesId: 466,
      ability: "motor-drive",
      item: "life-orb",
      moves: moves("wild-charge"),
    });
    expect(validateSlot(dex, electivire)).toEqual({ ...clean, species: true, any: true });
  });

  it("flags an item the regulation lacks, even on an illegal species", () => {
    expect(validateSlot(dex, slot({ speciesId: 447, item: "eviolite" }))).toMatchObject({
      species: true,
      item: true,
    });
  });

  it("flags moves the species can't learn here", () => {
    const incineroar = slot({ speciesId: 727, moves: moves("fake-out", "knock-off", "not-a-move") });
    expect(validateSlot(dex, incineroar)).toEqual({
      ...clean,
      moves: ["knock-off", "not-a-move"],
      any: true,
    });
  });

  it("flags an ability the species doesn't have", () => {
    expect(validateSlot(dex, slot({ speciesId: 445, ability: "levitate" }))).toMatchObject({
      ability: true,
      any: true,
    });
  });
});

describe("reconcileSlot", () => {
  it.each(["life-orb", "charizardite-y", null])("ends Mega Evolution when Garchomp holds %s", (item) => {
    const broken = slot({ speciesId: 445, item, megaEvolved: true });
    expect(reconcileSlot(dex, broken)).toEqual({ ...broken, megaEvolved: false });
  });

  it("returns the very same slot when there is nothing to fix", () => {
    const mega = slot({ speciesId: 445, item: "garchompite", megaEvolved: true });
    expect(reconcileSlot(dex, mega)).toBe(mega);
  });

  it("leaves an illegal species' saved data alone", () => {
    const illegal = slot({ speciesId: 466, item: "life-orb", megaEvolved: true });
    expect(reconcileSlot(dex, illegal)).toBe(illegal);
  });
});

describe("Champions templates against Reg M-C", () => {
  it("are fully legal: species, items, abilities and moves", () => {
    const found = new Set<string>();
    for (const s of CHAMPIONS_TEMPLATES.flatMap((template) => template.slots)) {
      const issues = validateSlot(dex, s);
      if (issues.species) found.add(`species ${s.speciesName}`);
      if (issues.item) found.add(`item ${s.item}`);
      if (issues.ability) found.add(`ability ${s.speciesName} ${s.ability}`);
      for (const move of issues.moves) found.add(`move ${s.speciesName} ${move}`);
    }
    expect([...found]).toEqual([]);
  });

  it("Mega Evolve at most one slot each, holding that Pokémon's own stone", () => {
    for (const template of CHAMPIONS_TEMPLATES) {
      const megas = template.slots.filter((s) => s.megaEvolved);
      expect(megas.length).toBeLessThanOrEqual(1);
      for (const s of megas) expect(reconcileSlot(dex, s)).toBe(s);
    }
  });
});
