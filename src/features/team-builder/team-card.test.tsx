import "@testing-library/jest-dom";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { championsTeamStore } from "@/store/team-store";
import { loadTestRegulation } from "@/test-utils/regulation";
import { renderApp } from "@/test-utils/render";
import { TeamCard } from "./team-card";

beforeAll(() => loadTestRegulation());
beforeEach(() => championsTeamStore("m-c").getState().clearTeam());
afterEach(() => jest.restoreAllMocks());

const store = () => championsTeamStore("m-c").getState();
const garchomp = { id: 445, name: "garchomp" };

function card() {
  const onEdit = jest.fn();
  const onChoose = jest.fn();
  renderApp(<TeamCard index={0} view="moves" onEdit={onEdit} onChoose={onChoose} />);
  return { onEdit, onChoose };
}

const openMenu = () => userEvent.click(screen.getByRole("button", { name: "More for Garchomp" }));

describe("empty team card", () => {
  it("asks to choose a Pokémon, not to open an editor with nothing in it", async () => {
    const { onEdit, onChoose } = card();
    await userEvent.click(screen.getByRole("button", { name: "Add Pokémon" }));
    expect(onChoose).toHaveBeenCalledWith(0);
    expect(onEdit).not.toHaveBeenCalled();
  });

  it("has no options menu", () => {
    card();
    expect(screen.queryByRole("button", { name: /^More for/ })).not.toBeInTheDocument();
  });
});

describe("filled team card", () => {
  beforeEach(() => store().setSpecies(0, garchomp));

  it("opens the editor when the card is pressed", async () => {
    const { onEdit, onChoose } = card();
    await userEvent.click(await screen.findByRole("button", { name: "Edit Garchomp" }));
    expect(onEdit).toHaveBeenCalledWith(0);
    expect(onChoose).not.toHaveBeenCalled();
  });

  it("opens an options menu without opening the editor", async () => {
    const { onEdit } = card();
    await openMenu();
    expect(screen.getByRole("button", { name: "More for Garchomp" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "Replace Pokémon",
      "Remove from team",
    ]);
    expect(onEdit).not.toHaveBeenCalled();
  });

  it("puts focus on the first item when the menu opens", async () => {
    card();
    await openMenu();
    expect(screen.getByRole("menuitem", { name: "Replace Pokémon" })).toHaveFocus();
  });

  it("asks to replace the Pokémon, and closes the menu", async () => {
    const { onChoose, onEdit } = card();
    await openMenu();
    await userEvent.click(screen.getByRole("menuitem", { name: "Replace Pokémon" }));
    expect(onChoose).toHaveBeenCalledWith(0);
    expect(onEdit).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("removes the Pokémon after the player confirms", async () => {
    const confirm = jest.spyOn(window, "confirm").mockReturnValue(true);
    card();
    await openMenu();
    await userEvent.click(screen.getByRole("menuitem", { name: "Remove from team" }));
    expect(confirm).toHaveBeenCalledWith("Remove Garchomp from this team?");
    expect(store().roster[0].speciesId).toBeNull();
  });

  it("keeps the Pokémon when the confirmation is declined", async () => {
    jest.spyOn(window, "confirm").mockReturnValue(false);
    card();
    await openMenu();
    await userEvent.click(screen.getByRole("menuitem", { name: "Remove from team" }));
    expect(store().roster[0].speciesId).toBe(445);
  });

  it("closes on Escape and gives focus back to the button", async () => {
    card();
    await openMenu();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "More for Garchomp" })).toHaveFocus();
  });

  it("closes on a press outside", async () => {
    card();
    await openMenu();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("moves between items with the arrow keys", async () => {
    card();
    await openMenu();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Remove from team" })).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Replace Pokémon" })).toHaveFocus();
  });

  it("lifts the card above its neighbours while the menu is open", async () => {
    card();
    const article = await screen.findByRole("article", { name: "Garchomp" });
    expect(article).not.toHaveClass("z-20");
    await openMenu();
    expect(article).toHaveClass("z-20");
  });
});
