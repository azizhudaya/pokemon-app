/**
 * Checks the generated datasets (scripts/gen-champions-data.mjs). Regenerate
 * with `npm run gen:champions` after bumping its pinned Showdown commit.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { slugify } from "@/lib/slug";
import type { RegulationData } from "@/lib/regulation/types";
import { CHAMPIONS_TEMPLATES } from "@/data/templates/champions-templates";

function load(id: string): RegulationData {
  const read = (file: string) => JSON.parse(readFileSync(join(__dirname, file), "utf8"));
  return { ...read(`reg-${id}.json`), moves: read(`moves-${id}.json`) };
}

const MD = load("m-d");
const MC = load("m-c");
const MB = load("m-b");

/** The legal entries Showdown lists; gender variants ride along uncounted. */
const listed = (data: RegulationData) => data.species.filter((s) => !s.variantOf);
const megas = (data: RegulationData) => data.species.flatMap((s) => s.megas);
const bySlug = (slug: string, data = MC) => data.species.find((s) => s.slug === slug);
const move = (slug: string, data = MC) => data.moves.find((m) => m.slug === slug);

describe("M-C roster", () => {
  it("has 267 species and forms plus 82 Megas", () => {
    expect(listed(MC)).toHaveLength(267);
    expect(megas(MC)).toHaveLength(82);
  });

  it("adds only the Meowstic female variant beyond the listed entries", () => {
    expect(MC.species.filter((s) => s.variantOf).map((s) => s.slug)).toEqual(["meowstic-female"]);
    expect(bySlug("meowstic-female")!.megas.map((m) => m.slug)).toEqual(["meowstic-f-mega"]);
  });

  it("includes Rillaboom and not Mewtwo", () => {
    expect(bySlug("rillaboom")).toBeDefined();
    expect(bySlug("mewtwo")).toBeUndefined();
  });

  it("keeps the app's saved PokeAPI ids and slugs", () => {
    expect(bySlug("indeedee-female")).toMatchObject({ showdownName: "Indeedee-F", dexNo: 876 });
    expect(bySlug("indeedee-female")!.id).toBeGreaterThan(10000);
    expect(bySlug("charizard")).toMatchObject({ id: 6, dexNo: 6 });
    expect(bySlug("rotom-wash")!.dexNo).toBe(479);
    expect(bySlug("ninetales-alola")).toBeDefined();
    expect(bySlug("tauros-paldea-aqua-breed")).toBeDefined();
  });

  it("agrees with every saved template slot whose species is still legal", () => {
    const slots = CHAMPIONS_TEMPLATES.flatMap((t) => t.slots);
    const found = slots.filter((slot) => bySlug(slot.speciesName!));
    expect(found).toHaveLength(slots.length);
    const mismatched = found
      .filter((slot) => bySlug(slot.speciesName!)!.id !== slot.speciesId)
      .map((slot) => [slot.speciesName, slot.speciesId]);
    expect(mismatched).toEqual([]);
  });

  it("has unique ids and slugs", () => {
    expect(new Set(MC.species.map((s) => s.id)).size).toBe(MC.species.length);
    expect(new Set(MC.species.map((s) => s.slug)).size).toBe(MC.species.length);
    expect(new Set(megas(MC).map((m) => m.slug)).size).toBe(82);
  });

  it("describes Mega Charizard Y", () => {
    const y = bySlug("charizard")!.megas.find((m) => m.stone === "charizardite-y");
    expect(y).toMatchObject({
      slug: "charizard-mega-y",
      name: "Mega Charizard Y",
      showdownName: "Charizard-Mega-Y",
      types: ["fire", "flying"],
      ability: { slug: "drought", name: "Drought" },
      baseStats: { hp: 78, attack: 104, defense: 78, specialAttack: 159, specialDefense: 115, speed: 100 },
    });
  });

  it("gives every Mega a legal stone and every entry one sprite", () => {
    const stones = new Set(MC.items.filter((i) => i.category === "mega-stone").map((i) => i.slug));
    for (const mega of megas(MC)) expect(stones).toContain(mega.stone);
    for (const entry of [...MC.species, ...megas(MC)]) {
      expect(entry.spriteUrl).toMatch(
        /^https:\/\/(play\.pokemonshowdown\.com\/sprites\/|raw\.githubusercontent\.com\/PokeAPI\/sprites\/)/,
      );
    }
  });

  it("uses PokeAPI pixel sprites only for the 11 Megas missing from gen5", () => {
    const fallback = [...MC.species, ...megas(MC)]
      .filter((e) => e.spriteUrl.includes("PokeAPI"))
      .map((e) => e.slug)
      .sort();
    expect(fallback).toEqual(
      [
        "barbaracle-mega", "dragalge-mega", "eelektross-mega", "falinks-mega", "malamar-mega",
        "pyroar-mega", "raichu-mega-x", "raichu-mega-y", "scolipede-mega", "scrafty-mega",
        "staraptor-mega",
      ].sort(),
    );
  });
});

describe("M-C items", () => {
  it("has 166 legal items, 81 of them Mega Stones", () => {
    expect(MC.items).toHaveLength(166);
    expect(MC.items.filter((i) => i.category === "mega-stone")).toHaveLength(81);
  });

  it("follows Champions availability", () => {
    const slugs = new Set(MC.items.map((i) => i.slug));
    for (const legal of ["life-orb", "expert-belt", "rocky-helmet", "choice-scarf", "focus-sash"]) {
      expect(slugs).toContain(legal);
    }
    for (const illegal of ["assault-vest", "choice-band", "choice-specs", "eviolite", "safety-goggles", "covert-cloak"]) {
      expect(slugs).not.toContain(illegal);
    }
  });
});

describe("M-C moves", () => {
  it("gives every species a learnset, including forms that inherit one", () => {
    for (const species of MC.species) expect(MC.learnsets[species.slug]?.length).toBeGreaterThan(0);
    expect(MC.learnsets["rotom-wash"]).toEqual(expect.arrayContaining(["hydro-pump", "thunderbolt"]));
    expect(MC.learnsets["aegislash-blade"]).toEqual(MC.learnsets["aegislash-shield"]);
  });

  it("only references moves that exist in the move list", () => {
    const known = new Set(MC.moves.map((m) => m.slug));
    const referenced = [...Object.values(MC.learnsets), ...Object.values(MC.removedMoves)].flat();
    expect(referenced.filter((slug) => !known.has(slug))).toEqual([]);
  });

  it("carries Champions values", () => {
    expect(move("slash")).toMatchObject({ power: 80, type: "normal", category: "physical" });
    expect(move("meteor-assault")!.power).toBe(170);
    expect(move("wish")!.pp).toBe(8);
    expect(move("strength-sap")!.pp).toBe(8);
    expect(move("heat-wave")).toMatchObject({ name: "Heat Wave", power: 95, accuracy: 90, pp: 12 });
    expect(move("swords-dance")).toMatchObject({ power: null, accuracy: "never-miss" });
    expect(move("protect")!.priority).toBe(4);
  });

  it("shows the PP the game shows: base PP capped at 20, then (pp / 5 + 1) * 4", () => {
    expect(move("protect")!.pp).toBe(8);
    expect(move("shadow-ball")!.pp).toBe(16);
    expect(move("make-it-rain")!.pp).toBe(8);
    expect(move("swords-dance")!.pp).toBe(20);
    // Moves that can't take PP boosts keep their base PP.
    expect(move("revival-blessing")!.pp).toBe(1);
    for (const m of MC.moves) {
      expect(m.pp).toBeLessThanOrEqual(20);
      expect(m.shortDesc.length).toBeGreaterThan(0);
    }
  });

  it("drops moves a species lost and remembers them as removed", () => {
    expect(MC.learnsets.archaludon).not.toContain("metal-burst");
    expect(MC.learnsets.archaludon).not.toContain("mirror-coat");
    expect(MC.removedMoves.archaludon).toEqual(expect.arrayContaining(["metal-burst", "mirror-coat"]));
    // Politoed lost Pound too, but Showdown's M-B data already lacks it.
    expect(MC.learnsets.politoed).not.toContain("pound");
  });

  it("never lists a move as both legal and removed", () => {
    for (const [slug, removed] of Object.entries(MC.removedMoves)) {
      expect(removed.filter((name) => MC.learnsets[slug].includes(name))).toEqual([]);
    }
  });
});

describe("ability descriptions", () => {
  it.each([
    ["m-c", MC],
    ["m-b", MB],
  ])("describes every ability a species or Mega in %s can have", (_, data) => {
    const slugs = data.species.flatMap((s) => [...s.abilities, ...s.megas.map((m) => m.ability)]).map((a) => a.slug);
    expect(slugs.filter((slug) => !data.abilities[slug])).toEqual([]);
  });
});

describe("saved slugs", () => {
  it("round-trips every name back to its slug", () => {
    const abilities = MC.species.flatMap((s) => [...s.abilities, ...s.megas.map((m) => m.ability)]);
    const mismatched = [...MC.items, ...MC.moves, ...abilities].filter((e) => slugify(e.name) !== e.slug);
    expect(mismatched).toEqual([]);
  });

  it("covers the tricky names", () => {
    expect(move("will-o-wisp")!.name).toBe("Will-O-Wisp");
    expect(MC.items.find((i) => i.slug === "kings-rock")!.name).toBe("King's Rock");
    expect(MC.items.find((i) => i.slug === "charizardite-y")!.name).toBe("Charizardite Y");
  });
});

describe("v1.3 balance patch (every regulation still played)", () => {
  it.each([["m-d", MD], ["m-c", MC]] as const)("applies the move changes in %s", (_, data) => {
    expect(move("rock-slide", data)).toMatchObject({ accuracy: 95, shortDesc: "20% chance to make the foe(s) flinch." });
    expect(move("screech", data)!.accuracy).toBe(100);
    expect(move("metal-sound", data)!.accuracy).toBe(100);
    expect(move("steel-wing", data)!.accuracy).toBe(100);
    expect(move("frost-breath", data)!.accuracy).toBe(100);
  });

  it.each([["m-d", MD], ["m-c", MC]] as const)("adds the new learners in %s", (_, data) => {
    expect(data.learnsets.emboar).toContain("slack-off");
    expect(data.learnsets.hydreigon).toContain("roost");
    expect(data.learnsets.emolga).toContain("tailwind");
    expect(data.learnsets.umbreon).toEqual(expect.arrayContaining(["wonder-room", "play-rough"]));
    expect(data.learnsets.annihilape).toContain("psych-up");
  });
});

describe("M-D dataset", () => {
  const NEW_SPECIES = [
    "grumpig", "flygon", "zangoose", "seviper", "kecleon", "regirock", "regice", "registeel",
    "latias", "latios", "porygon-z", "heatran", "regigigas", "cryogonal", "cobalion", "terrakion",
    "virizion", "greninja-battle-bond", "regieleki", "regidrago", "grafaiai", "flamigo", "dondozo",
    "tatsugiri-curly", "tatsugiri-droopy", "tatsugiri-stretchy",
  ];
  const NEW_ITEMS = [
    "choice-band", "choice-specs", "assault-vest", "weakness-policy", "toxic-orb", "flame-orb",
    "adrenaline-orb", "mirror-herb",
  ];
  const NEW_STONES = ["heatranite", "latiasite", "latiosite", "tatsugirinite"];

  it("is M-C plus the 24 newly usable Pokémon (Tatsugiri in all three forms)", () => {
    const mc = new Set(MC.species.map((s) => s.slug));
    expect(MD.species.map((s) => s.slug).filter((slug) => !mc.has(slug)).sort()).toEqual([...NEW_SPECIES].sort());
    expect(MC.species.filter((s) => !bySlug(s.slug, MD))).toEqual([]);
  });

  it("adds Mega Latias, Latios, Heatran and Tatsugiri", () => {
    expect(megas(MD)).toHaveLength(megas(MC).length + 6);
    expect(bySlug("heatran", MD)!.megas).toEqual([
      expect.objectContaining({ name: "Mega Heatran", stone: "heatranite", ability: { slug: "water-compaction", name: "Water Compaction" } }),
    ]);
    const tatsugiri = ["curly", "droopy", "stretchy"].map((form) => bySlug(`tatsugiri-${form}`, MD)!.megas[0]);
    expect(tatsugiri.map((m) => m.name)).toEqual([
      "Mega Tatsugiri Curly", "Mega Tatsugiri Droopy", "Mega Tatsugiri Stretchy",
    ]);
    for (const mega of tatsugiri) expect(mega).toMatchObject({ stone: "tatsugirinite", ability: { slug: "special-order" } });
  });

  it("adds the eight new items and four Mega Stones", () => {
    const mc = new Set(MC.items.map((i) => i.slug));
    expect(MD.items.map((i) => i.slug).filter((slug) => !mc.has(slug)).sort()).toEqual(
      [...NEW_ITEMS, ...NEW_STONES].sort(),
    );
  });

  it("keeps every new species out of M-C", () => {
    for (const slug of NEW_SPECIES) expect(bySlug(slug, MC)).toBeUndefined();
  });

  it("keeps the app's PokeAPI ids for the new forms", () => {
    expect(bySlug("greninja-battle-bond", MD)).toMatchObject({ name: "Greninja Battle Bond", dexNo: 658 });
    expect(bySlug("tatsugiri-curly", MD)).toMatchObject({ id: 978, showdownName: "Tatsugiri" });
  });

  it("has unique ids and slugs and a learnset for every species", () => {
    expect(new Set(MD.species.map((s) => s.id)).size).toBe(MD.species.length);
    expect(new Set(megas(MD).map((m) => m.slug)).size).toBe(megas(MD).length);
    for (const species of MD.species) expect(MD.learnsets[species.slug]?.length).toBeGreaterThan(0);
  });
});

describe("M-B dataset", () => {
  it("has its own roster", () => {
    expect(listed(MB)).toHaveLength(238);
    expect(megas(MB)).toHaveLength(76);
    expect(MB.learnsets.archaludon).toContain("metal-burst");
  });
});

describe("size budget", () => {
  it.each(["m-d", "m-c", "m-b"])("keeps %s under 120 KB gzipped", (id) => {
    const bytes = [`reg-${id}.json`, `moves-${id}.json`]
      .map((file) => gzipSync(readFileSync(join(__dirname, file))).length)
      .reduce((a, b) => a + b, 0);
    expect(bytes).toBeLessThan(120 * 1024);
  });
});
