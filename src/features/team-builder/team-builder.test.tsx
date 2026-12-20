import "@testing-library/jest-dom";
import { screen } from "@testing-library/react";
import { championsTeamStore } from "@/store/team-store";
import { loadTestRegulation } from "@/test-utils/regulation";
import { renderApp } from "@/test-utils/render";
import { TeamBuilder } from "./team-builder";

beforeAll(() => loadTestRegulation());
beforeEach(() => championsTeamStore("m-c").getState().clearTeam());

const store = () => championsTeamStore("m-c").getState();
const warning = () => screen.queryByText(/Only one can Mega Evolve per battle/);

describe("Mega Stone warning", () => {
  // The warning is hidden (SHOW_MEGA_STONE_WARNING in team-builder.tsx); re-enable with it.
  it.skip("warns when more than one Pokémon holds a Mega Stone", () => {
    store().setSpeciesAsMega(0, { id: 6, name: "charizard" }, "charizardite-y");
    store().setSpecies(1, { id: 445, name: "garchomp" });
    store().setItem(1, "garchompite");
    renderApp(<TeamBuilder />);
    expect(warning()).toBeInTheDocument();
  });

  it("stays quiet for one Mega Stone", () => {
    store().setSpeciesAsMega(0, { id: 6, name: "charizard" }, "charizardite-y");
    store().setSpecies(1, { id: 445, name: "garchomp" });
    store().setItem(1, "life-orb");
    renderApp(<TeamBuilder />);
    expect(warning()).not.toBeInTheDocument();
  });
});

describe("duplicate item warning", () => {
  const duplicate = () => screen.queryByText(/No two Pokémon can hold the same item/);

  it("names the item and how many hold it", () => {
    store().setSpecies(0, { id: 445, name: "garchomp" });
    store().setItem(0, "focus-sash");
    store().setSpecies(1, { id: 1000, name: "gholdengo" });
    store().setItem(1, "focus-sash");
    renderApp(<TeamBuilder />);
    expect(duplicate()).toHaveTextContent("Focus Sash is held by 2 Pokémon");
    // A warning only: both keep their item.
    expect(store().roster.slice(0, 2).map((s) => s.item)).toEqual(["focus-sash", "focus-sash"]);
  });

  it("stays quiet for different items and for Pokémon without one", () => {
    store().setSpecies(0, { id: 445, name: "garchomp" });
    store().setItem(0, "focus-sash");
    store().setSpecies(1, { id: 1000, name: "gholdengo" });
    store().setItem(1, "life-orb");
    store().setSpecies(2, { id: 6, name: "charizard" });
    store().setSpecies(3, { id: 3, name: "venusaur" });
    renderApp(<TeamBuilder />);
    expect(duplicate()).not.toBeInTheDocument();
  });
});

describe("Mega team card", () => {
  it("shows the Mega's name, ability and stone", () => {
    store().setSpeciesAsMega(0, { id: 6, name: "charizard" }, "charizardite-y");
    renderApp(<TeamBuilder />);
    const card = screen.getByRole("article", { name: "Mega Charizard Y" });
    expect(card).toHaveTextContent("Drought");
    expect(card).toHaveTextContent("Charizardite Y");
  });
});
