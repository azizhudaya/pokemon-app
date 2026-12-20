import "@testing-library/jest-dom";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderApp } from "@/test-utils/render";
import { loadTestRegulation } from "@/test-utils/regulation";
import { PokemonPickerDialog, type PickedPokemon } from "./pokemon-picker";

beforeAll(() => loadTestRegulation());

function openPicker(current: PickedPokemon | null = null) {
  const onPick = jest.fn();
  const onClose = jest.fn();
  renderApp(<PokemonPickerDialog title="Add a Pokémon" current={current} onPick={onPick} onClose={onClose} />);
  return { input: screen.getByRole("combobox", { name: "Pokémon search" }), onPick, onClose };
}

async function search(query: string) {
  const opened = openPicker();
  fireEvent.change(opened.input, { target: { value: query } });
  await waitFor(() => expect(screen.getAllByRole("option").length).toBeLessThan(20));
  return { ...opened, names: screen.getAllByRole("option").map((o) => o.textContent) };
}

describe("PokemonPickerDialog", () => {
  it("is a titled dialog with the search focused", () => {
    const { input } = openPicker();
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Add a Pokémon");
    expect(input).toHaveFocus();
  });

  it("lists every legal species and Mega, not just the first few", () => {
    openPicker();
    expect(screen.getAllByRole("option")).toHaveLength(346);
  });

  it("offers each Mega as its own result", async () => {
    const { names } = await search("mega charizard");
    expect(names).toEqual(["Mega Charizard X#6", "Mega Charizard Y#6"]);
  });

  it("finds forms by name and leaves out illegal species", async () => {
    const { input, names } = await search("rotom");
    expect(names).toContain("Rotom Wash#479");
    fireEvent.change(input, { target: { value: "mewtwo" } });
    await waitFor(() => expect(screen.queryAllByRole("option")).toHaveLength(0));
    expect(screen.getByText(/No Pokémon in Reg M-C match/)).toBeInTheDocument();
  });

  it("reports the stone with a Mega pick", async () => {
    const { onPick } = await search("mega charizard y");
    fireEvent.click(screen.getByRole("option", { name: /Mega Charizard Y/ }));
    expect(onPick).toHaveBeenCalledWith({ id: 6, name: "charizard", megaStone: "charizardite-y" });
  });

  it("reports a plain pick without a stone, from the keyboard", async () => {
    const { input, onPick } = await search("gholdengo");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onPick).toHaveBeenCalledWith({ id: 1000, name: "gholdengo" });
  });

  it("marks the slot's current Pokémon", () => {
    openPicker({ id: 6, name: "charizard", megaStone: "charizardite-y" });
    const current = screen.getByRole("option", { name: /Mega Charizard Y/ });
    expect(current).toHaveAttribute("aria-current", "true");
    expect(current).toHaveTextContent("Current");
  });

  it("clears the search on the first Escape and closes on the next", async () => {
    const { input, onClose } = openPicker();
    fireEvent.change(input, { target: { value: "rotom" } });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input).toHaveValue("");
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  it("scrolls the highlighted option into view on arrow keys", () => {
    const scrollIntoView = jest.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
    const { input } = openPicker();
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
  });
});
