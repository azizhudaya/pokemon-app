import { loadTestRegulation } from "@/test-utils/regulation";
import { championsTeamStore } from "./team-store";

beforeAll(() => loadTestRegulation());
beforeEach(() => championsTeamStore("m-c").getState().clearTeam());

const store = () => championsTeamStore("m-c").getState();
const slot = (index = 0) => store().roster[index];
const charizard = { id: 6, name: "charizard" };

describe("setSpeciesAsMega", () => {
  it("sets the base species, its stone and Mega Evolution", () => {
    store().setMove(0, 0, "tackle");
    store().setSpeciesAsMega(0, charizard, "charizardite-y");
    expect(slot()).toMatchObject({
      speciesId: 6,
      speciesName: "charizard",
      item: "charizardite-y",
      megaEvolved: true,
      moves: [null, null, null, null],
      ability: null,
    });
  });
});

describe("megaEvolve and revertMega", () => {
  it("locks in the Mega, and reverting keeps the stone", () => {
    store().setSpecies(0, charizard);
    store().setItem(0, "charizardite-x");
    expect(slot().megaEvolved).toBe(false);
    store().megaEvolve(0);
    expect(slot()).toMatchObject({ item: "charizardite-x", megaEvolved: true });
    store().revertMega(0);
    expect(slot()).toMatchObject({ item: "charizardite-x", megaEvolved: false });
  });
});

describe("setItem", () => {
  it.each([null, "life-orb", "garchompite"])("ends Mega Evolution when the item becomes %s", (item) => {
    store().setSpeciesAsMega(0, charizard, "charizardite-y");
    store().setItem(0, item);
    expect(slot()).toMatchObject({ item, megaEvolved: false });
  });

  it("keeps Mega Evolution when the same stone is set again", () => {
    store().setSpeciesAsMega(0, charizard, "charizardite-y");
    store().setItem(0, "charizardite-y");
    expect(slot().megaEvolved).toBe(true);
  });
});

describe("setMoves", () => {
  it("stores the picked moves in order, padded to four", () => {
    store().setSpecies(0, charizard);
    store().setMoves(0, ["heat-wave", "protect"]);
    expect(slot().moves).toEqual(["heat-wave", "protect", null, null]);
  });

  it("never stores more than four", () => {
    store().setMoves(0, ["a", "b", "c", "d", "e"]);
    expect(slot().moves).toEqual(["a", "b", "c", "d"]);
  });
});
