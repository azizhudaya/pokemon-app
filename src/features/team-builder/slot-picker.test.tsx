import "@testing-library/jest-dom";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { championsTeamStore } from "@/store/team-store";
import { loadTestRegulation } from "@/test-utils/regulation";
import { renderApp } from "@/test-utils/render";
import { SlotPicker } from "./slot-picker";

beforeAll(() => loadTestRegulation());
beforeEach(() => championsTeamStore("m-c").getState().clearTeam());

const store = () => championsTeamStore("m-c").getState();
const garchomp = { id: 445, name: "garchomp" };

function open() {
  const onDone = jest.fn();
  const onPicked = jest.fn();
  renderApp(<SlotPicker index={0} onDone={onDone} onPicked={onPicked} />);
  return { onDone, onPicked, dialog: screen.getByRole("dialog") };
}

async function pick(query: string, option: RegExp) {
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByRole("combobox"), { target: { value: query } });
  fireEvent.click(await within(dialog).findByRole("option", { name: option }));
}

describe("SlotPicker", () => {
  it("is titled for filling an empty slot", () => {
    const { dialog } = open();
    expect(dialog).toHaveAccessibleName("Add a Pokémon");
  });

  it("is titled for replacing, with the Pokémon's name, when the slot is filled", () => {
    store().setSpecies(0, garchomp);
    const { dialog } = open();
    expect(dialog).toHaveAccessibleName("Replace Garchomp");
  });

  it("puts the picked Pokémon in the slot, then reports done and picked", async () => {
    const { onDone, onPicked } = open();
    await pick("gholdengo", /Gholdengo/);
    expect(store().roster[0]).toMatchObject({ speciesId: 1000, speciesName: "gholdengo" });
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onPicked).toHaveBeenCalledTimes(1);
  });

  it("replaces a Pokémon with a fresh build, not the old one's item", async () => {
    store().setSpecies(0, garchomp);
    store().setItem(0, "life-orb");
    open();
    await pick("gholdengo", /Gholdengo/);
    expect(store().roster[0]).toMatchObject({ speciesId: 1000, item: null });
  });

  it("brings the stone and Mega Evolves when a Mega is picked", async () => {
    open();
    await pick("mega charizard x", /Mega Charizard X/);
    expect(store().roster[0]).toMatchObject({ speciesId: 6, item: "charizardite-x", megaEvolved: true });
  });

  it("keeps the build when the same Pokémon is picked again, and still reports it", async () => {
    store().setSpecies(0, garchomp);
    store().setItem(0, "life-orb");
    const { onDone, onPicked } = open();
    await pick("garchomp", /^Garchomp/);
    expect(store().roster[0]).toMatchObject({ speciesId: 445, item: "life-orb" });
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onPicked).toHaveBeenCalledTimes(1);
  });

  it("changes nothing and doesn't report a pick when dismissed", async () => {
    store().setSpecies(0, garchomp);
    const { onDone, onPicked } = open();
    await userEvent.keyboard("{Escape}");
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onPicked).not.toHaveBeenCalled();
    expect(store().roster[0]).toMatchObject({ speciesId: 445 });
  });

  it("works without an onPicked callback", async () => {
    const onDone = jest.fn();
    renderApp(<SlotPicker index={0} onDone={onDone} />);
    await pick("gholdengo", /Gholdengo/);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(store().roster[0]).toMatchObject({ speciesId: 1000 });
  });
});

describe("SlotPicker: a Pokémon already on the team", () => {
  const rotomWash = { id: 10009, name: "rotom-wash" };
  const dialog = () => screen.getByRole("dialog");
  const search = (query: string) =>
    fireEvent.change(within(dialog()).getByRole("combobox"), { target: { value: query } });

  beforeEach(() => store().setSpecies(1, garchomp));

  it("can't be picked for another slot, and says why", async () => {
    const { onDone, onPicked } = open();
    search("garchomp");
    const option = await within(dialog()).findByRole("option", { name: /^Garchomp/ });
    expect(option).toHaveAttribute("aria-disabled", "true");
    expect(option).toHaveTextContent("Already on your team");
    fireEvent.click(option);
    expect(store().roster[0].speciesId).toBeNull();
    expect(onDone).not.toHaveBeenCalled();
    expect(onPicked).not.toHaveBeenCalled();
  });

  it("can't be picked with Enter either", async () => {
    open();
    search("garchomp");
    // Wait for the search to narrow the list: Enter picks the highlighted row.
    await waitFor(() => expect(within(dialog()).getAllByRole("option").length).toBeLessThan(5));
    fireEvent.keyDown(within(dialog()).getByRole("combobox"), { key: "Enter" });
    expect(store().roster[0].speciesId).toBeNull();
  });

  it("blocks every Mega of it too: same species", async () => {
    open();
    search("mega garchomp");
    const megas = await within(dialog()).findAllByRole("option", { name: /Mega Garchomp/ });
    expect(megas).toHaveLength(2);
    for (const mega of megas) {
      expect(mega).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(mega);
    }
    expect(store().roster[0].speciesId).toBeNull();
  });

  it("blocks another form of the same Pokédex number", async () => {
    store().setSpecies(1, rotomWash);
    open();
    search("rotom heat");
    const option = await within(dialog()).findByRole("option", { name: /Rotom Heat/ });
    expect(option).toHaveAttribute("aria-disabled", "true");
  });

  it("leaves every other Pokémon pickable", async () => {
    open();
    search("gholdengo");
    const option = await within(dialog()).findByRole("option", { name: /Gholdengo/ });
    expect(option).not.toHaveAttribute("aria-disabled");
    expect(option).not.toHaveTextContent("Already on your team");
  });

  it("doesn't block the slot's own Pokémon when replacing it", async () => {
    store().clearTeam();
    store().setSpecies(0, garchomp);
    open();
    search("garchomp");
    const option = await within(dialog()).findByRole("option", { name: /^Garchomp/ });
    expect(option).not.toHaveAttribute("aria-disabled");
  });

  it("frees a Pokémon again once it leaves the team", async () => {
    store().clearSlot(1);
    open();
    search("garchomp");
    const option = await within(dialog()).findByRole("option", { name: /^Garchomp/ });
    expect(option).not.toHaveAttribute("aria-disabled");
  });
});

