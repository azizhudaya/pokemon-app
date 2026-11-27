import { fireEvent, render, screen } from "@testing-library/react";
import { PokemonPicker } from "./pokemon-picker";

const INDEX = Array.from({ length: 1300 }, (_, i) => ({
  id: i + 1,
  name: `mon-${i + 1}`,
  displayName: `Mon ${i + 1}`,
}));

jest.mock("@/features/pokemon-data/hooks", () => ({
  usePokemonIndex: () => ({ data: INDEX, isLoading: false, isError: false }),
}));

function openPicker() {
  render(<PokemonPicker value={null} onSelect={() => {}} />);
  fireEvent.focus(screen.getByRole("combobox"));
}

describe("PokemonPicker list", () => {
  it("lists every Pokémon, not just the first few", () => {
    openPicker();
    expect(screen.getAllByRole("option")).toHaveLength(INDEX.length);
  });

  it("keeps the input focused when the list or its scrollbar is pressed", () => {
    openPicker();
    // fireEvent returns false when the handler called preventDefault().
    expect(fireEvent.mouseDown(screen.getByRole("listbox"))).toBe(false);
  });

  it("scrolls the highlighted option into view on arrow keys", () => {
    const scrollIntoView = jest.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
    openPicker();
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
  });
});
