import "@testing-library/jest-dom";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { championsTeamStore } from "@/store/team-store";
import { loadTestRegulation } from "@/test-utils/regulation";
import { renderApp } from "@/test-utils/render";
import { ShowdownModal } from "./showdown-modal";

beforeAll(() => loadTestRegulation());
beforeEach(() => championsTeamStore("m-c").getState().clearTeam());

describe("Showdown import and export dialog", () => {
  it("imports into the builder using the regulation's ids and slugs", async () => {
    renderApp(<ShowdownModal open onClose={() => {}} />);
    await userEvent.click(screen.getByRole("tab", { name: "Import" }));
    await userEvent.type(
      screen.getByRole("textbox", { name: "Showdown import text" }),
      "Charizard-Mega-Y @ Charizardite Y\n- Heat Wave",
    );
    await userEvent.click(screen.getByRole("button", { name: "Import team" }));
    expect(championsTeamStore("m-c").getState().roster[0]).toMatchObject({
      speciesId: 6,
      item: "charizardite-y",
      megaEvolved: true,
      moves: ["heat-wave", null, null, null],
    });
  });

  it("exports Showdown names", () => {
    championsTeamStore("m-c").getState().setSpeciesAsMega(0, { id: 6, name: "charizard" }, "charizardite-y");
    renderApp(<ShowdownModal open onClose={() => {}} />);
    expect(screen.getByRole("textbox", { name: "Showdown export text" })).toHaveValue(
      "Charizard-Mega-Y @ Charizardite Y",
    );
  });
});
