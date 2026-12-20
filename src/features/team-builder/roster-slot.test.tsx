import "@testing-library/jest-dom";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { championsTeamStore } from "@/store/team-store";
import { loadTestRegulation } from "@/test-utils/regulation";
import { renderApp } from "@/test-utils/render";
import { RosterSlot } from "./roster-slot";

beforeAll(() => loadTestRegulation());
beforeEach(() => championsTeamStore("m-c").getState().clearTeam());

const store = () => championsTeamStore("m-c").getState();
const slot = () => store().roster[0];
const charizard = { id: 6, name: "charizard" };
const garchomp = { id: 445, name: "garchomp" };
const gholdengo = { id: 1000, name: "gholdengo" };

function openSlot() {
  renderApp(<RosterSlot index={0} />);
}

const field = (name: string) => screen.getByLabelText(name, { selector: "input" });

/** Opens a searchable field and returns its option labels. */
function optionsOf(name: string) {
  fireEvent.focus(field(name));
  return within(screen.getByRole("listbox")).getAllByRole("option").map((o) => o.textContent);
}

function chooseItem(label: string) {
  fireEvent.focus(field("Item"));
  fireEvent.click(screen.getByRole("option", { name: label }));
}

describe("ability field", () => {
  it("is disabled, with the reason, for a species with one ability", () => {
    store().setSpecies(0, gholdengo);
    openSlot();
    expect(field("Ability")).toHaveValue("Good as Gold");
    expect(field("Ability")).toBeDisabled();
    expect(field("Ability")).toHaveAccessibleDescription("Its only ability");
    // Disabled, but without the "not allowed" cursor.
    expect(field("Ability")).toHaveClass("cursor-default");
    expect(field("Ability")).not.toHaveClass("cursor-not-allowed");
    expect(screen.queryByRole("combobox", { name: "Ability" })).not.toBeInTheDocument();
    expect(slot().ability).toBe("good-as-gold");
  });

  it("is a choice for a species with several, starting on the first", () => {
    store().setSpecies(0, garchomp);
    openSlot();
    expect(screen.getByRole("combobox", { name: "Ability" })).toHaveValue("Sand Veil");
    expect(slot().ability).toBe("sand-veil");
  });
});

describe("ability description", () => {
  const description = () => screen.queryByTestId("ability-description");

  it("explains the chosen ability and follows a new choice", () => {
    store().setSpecies(0, garchomp);
    openSlot();
    expect(description()).toHaveTextContent(
      "If Sandstorm is active, this Pokemon's evasiveness is 1.25×; immunity to Sandstorm.",
    );
    fireEvent.focus(field("Ability"));
    fireEvent.click(screen.getByRole("option", { name: /^Rough Skin/ }));
    expect(description()).toHaveTextContent("Pokemon making contact with this Pokemon lose 1/8 of their max HP.");
  });

  it("describes each option in the list", () => {
    store().setSpecies(0, garchomp);
    openSlot();
    expect(optionsOf("Ability")).toContain(
      "Rough Skin (hidden)Pokemon making contact with this Pokemon lose 1/8 of their max HP.",
    );
  });

  it("explains a fixed ability too", () => {
    store().setSpecies(0, gholdengo);
    openSlot();
    expect(description()).toHaveTextContent("This Pokemon is immune to Status moves.");
  });

  it("explains the Mega's ability while Mega Evolved", async () => {
    store().setSpecies(0, garchomp);
    store().setItem(0, "garchompite");
    openSlot();
    await userEvent.click(screen.getByRole("button", { name: "Mega Evolve" }));
    expect(description()).toHaveTextContent("This Pokemon's Ground/Rock/Steel attacks do 1.3× in Sandstorm");
  });
});

describe("item field", () => {
  it("offers the regulation's items and only this species' stones", () => {
    store().setSpecies(0, charizard);
    openSlot();
    const options = optionsOf("Item");
    expect(options).toEqual(expect.arrayContaining(["No item", "Life Orb", "Charizardite X", "Charizardite Y"]));
    expect(options).not.toContain("Assault Vest");
    expect(options).not.toContain("Garchompite");
  });

  it("is locked to the stone while Mega Evolved, with a way back", async () => {
    store().setSpeciesAsMega(0, charizard, "charizardite-y");
    openSlot();
    expect(field("Item")).toHaveValue("Charizardite Y");
    expect(field("Item")).toBeDisabled();
    expect(field("Item")).toHaveAccessibleDescription("Locked while Mega Evolved");
    expect(field("Ability")).toHaveValue("Drought");
    expect(field("Ability")).toBeDisabled();
    expect(field("Ability")).toHaveAccessibleDescription("Set by the Mega form");
    expect(screen.getByRole("heading", { name: "Mega Charizard Y" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Revert to base form" }));
    expect(slot()).toMatchObject({ item: "charizardite-y", megaEvolved: false });
    expect(screen.getByRole("combobox", { name: "Item" })).toHaveValue("Charizardite Y");
    expect(screen.getByRole("combobox", { name: "Ability" })).toHaveValue("Blaze");
  });

  it("has no separate Mega Evolution toggle", () => {
    store().setSpecies(0, charizard);
    store().setItem(0, "charizardite-y");
    openSlot();
    expect(screen.queryByText("Use base form")).not.toBeInTheDocument();
    expect(screen.queryByText("Mega Evolution")).not.toBeInTheDocument();
  });
});

describe("Mega Evolve prompt", () => {
  const dialog = () => screen.queryByRole("dialog");

  beforeEach(() => store().setSpecies(0, garchomp));

  it("asks when a compatible stone is chosen, and Mega Evolves on confirm", async () => {
    openSlot();
    chooseItem("Garchompite");
    expect(dialog()).toHaveAccessibleName("Mega Evolve Garchomp into Mega Garchomp?");
    await userEvent.click(screen.getByRole("button", { name: "Mega Evolve" }));
    expect(dialog()).not.toBeInTheDocument();
    expect(slot()).toMatchObject({ item: "garchompite", megaEvolved: true });
    expect(field("Ability")).toHaveValue("Sand Force");
  });

  it("keeps the base form holding the stone on cancel", async () => {
    openSlot();
    chooseItem("Garchompite");
    await userEvent.click(screen.getByRole("button", { name: "Keep base form" }));
    expect(dialog()).not.toBeInTheDocument();
    expect(slot()).toMatchObject({ item: "garchompite", megaEvolved: false });
  });

  it("stays closed for an ordinary item", () => {
    openSlot();
    chooseItem("Life Orb");
    expect(dialog()).not.toBeInTheDocument();
  });

  it("traps focus and treats Escape as cancel", async () => {
    openSlot();
    chooseItem("Garchompite");
    const confirm = screen.getByRole("button", { name: "Mega Evolve" });
    const cancel = screen.getByRole("button", { name: "Keep base form" });
    expect(confirm).toHaveFocus();
    await userEvent.tab();
    expect(cancel).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(confirm).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
    expect(slot().megaEvolved).toBe(false);
  });
});

describe("Mega Evolve button", () => {
  const button = () => screen.queryByRole("button", { name: "Mega Evolve" });
  const holding = (item: string) => {
    store().setSpecies(0, garchomp);
    store().setItem(0, item);
    openSlot();
  };

  it("Mega Evolves a Pokémon already holding its stone, without asking again", async () => {
    holding("garchompite");
    await userEvent.click(button()!);
    expect(slot()).toMatchObject({ item: "garchompite", megaEvolved: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(field("Ability")).toHaveValue("Sand Force");
    expect(button()).not.toBeInTheDocument();
  });

  it("is there after the player keeps the base form", async () => {
    store().setSpecies(0, garchomp);
    openSlot();
    chooseItem("Garchompite");
    await userEvent.click(screen.getByRole("button", { name: "Keep base form" }));
    await userEvent.click(button()!);
    expect(slot().megaEvolved).toBe(true);
  });

  it("is back after reverting to the base form", async () => {
    store().setSpeciesAsMega(0, charizard, "charizardite-y");
    openSlot();
    expect(button()).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Revert to base form" }));
    expect(button()).toBeInTheDocument();
  });

  it.each(["life-orb", "charizardite-y"])("stays away when Garchomp holds %s", (item) => {
    holding(item);
    expect(button()).not.toBeInTheDocument();
  });
});

describe("moves", () => {
  it("picks from the species' legal moves into the saved slots", async () => {
    store().setSpecies(0, charizard);
    openSlot();
    const moves = screen.getByRole("combobox", { name: "Moves" });
    await userEvent.type(moves, "heat wave");
    await userEvent.keyboard("{Enter}");
    expect(slot().moves).toEqual(["heat-wave", null, null, null]);
    await userEvent.keyboard("{Escape}{Escape}");
    expect(screen.queryByRole("combobox", { name: "Move 1" })).not.toBeInTheDocument();
  });
});

describe("identity", () => {
  it("shows the Pokémon without a way to change or remove it", () => {
    store().setSpecies(0, garchomp);
    openSlot();
    expect(screen.getByRole("heading", { name: "Garchomp" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Pokémon search" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Remove Pokémon|Change/ })).not.toBeInTheDocument();
  });
});
