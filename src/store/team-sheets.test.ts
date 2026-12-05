/** Each Champions regulation keeps its own team, seeded from the pre-split team. */
import { championsTeamStore, LEGACY_CHAMPIONS_KEY } from "./team-store";

const legacyTeam = (speciesName: string, speciesId: number) =>
  JSON.stringify({
    state: { roster: [{ speciesId, speciesName, moves: [null, null, null, null], evs: {}, level: 50 }] },
    version: 2,
  });

describe("Champions team sheets", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the M-C and M-D teams apart", () => {
    const md = championsTeamStore("m-d");
    const mc = championsTeamStore("m-c");
    md.getState().clearTeam();
    mc.getState().clearTeam();

    md.getState().setSpecies(0, { id: 485, name: "heatran" });
    mc.getState().setSpecies(0, { id: 727, name: "incineroar" });

    expect(md.getState().roster[0].speciesName).toBe("heatran");
    expect(mc.getState().roster[0].speciesName).toBe("incineroar");
    expect(JSON.parse(localStorage.getItem("vgc-analyzer:team:champions:m-d")!).state.roster[0].speciesName).toBe("heatran");
    expect(JSON.parse(localStorage.getItem("vgc-analyzer:team:champions:m-c")!).state.roster[0].speciesName).toBe("incineroar");
  });

  it("starts both sheets from the team saved before the split, and leaves that team in place", async () => {
    localStorage.setItem(LEGACY_CHAMPIONS_KEY, legacyTeam("garchomp", 445));
    // A sheet not created yet in this test run reads storage on creation.
    const fresh = [championsTeamStore("seed-test-a"), championsTeamStore("seed-test-b")];
    for (const store of fresh) {
      await store.persist.rehydrate();
      expect(store.getState().roster[0].speciesName).toBe("garchomp");
    }
    fresh[0].getState().setSpecies(0, { id: 6, name: "charizard" });
    expect(fresh[1].getState().roster[0].speciesName).toBe("garchomp");
    expect(localStorage.getItem(LEGACY_CHAMPIONS_KEY)).toBe(legacyTeam("garchomp", 445));
  });

  it("prefers a sheet's own save over the old team", async () => {
    localStorage.setItem(LEGACY_CHAMPIONS_KEY, legacyTeam("garchomp", 445));
    localStorage.setItem("vgc-analyzer:team:champions:m-c", legacyTeam("sneasler", 903));
    const mc = championsTeamStore("m-c");
    await mc.persist.rehydrate();
    expect(mc.getState().roster[0].speciesName).toBe("sneasler");
  });
});
