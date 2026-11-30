import "@testing-library/jest-dom";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderApp } from "@/test-utils/render";
import { loadTestRegulation } from "@/test-utils/regulation";
import { PokemonPicker } from "./pokemon-picker";

beforeAll(() => loadTestRegulation());

function openPicker(onSelect = jest.fn()) {
  renderApp(<PokemonPicker value={null} onSelect={onSelect} />);
  const input = screen.getByRole("combobox");
  fireEvent.focus(input);
  return { input, onSelect };
}

async function search(query: string) {
  const { input, onSelect } = openPicker();
  fireEvent.change(input, { target: { value: query } });
  await waitFor(() => expect(screen.getAllByRole("option").length).toBeLessThan(20));
  return { input, onSelect, names: screen.getAllByRole("option").map((o) => o.textContent) };
}

describe("PokemonPicker list", () => {
  it("lists every legal species and Mega, not just the first few", () => {
    openPicker();
    expect(screen.getAllByRole("option")).toHaveLength(346);
  });

  it("offers each Mega as its own result", async () => {
    const { names } = await search("mega charizard");
    expect(names).toEqual(["Mega Charizard X#6", "Mega Charizard Y#6"]);
  });

  it("finds forms by name and leaves out illegal species", async () => {
    const { names } = await search("rotom");
    expect(names).toContain("Rotom Wash#479");
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "mewtwo" } });
    await waitFor(() => expect(screen.queryAllByRole("option")).toHaveLength(0));
    expect(screen.getByText(/No Pokémon in Reg M-C match/)).toBeInTheDocument();
  });

  it("reports the stone with a Mega pick", async () => {
    const { onSelect } = await search("mega charizard y");
    fireEvent.click(screen.getByRole("option", { name: /Mega Charizard Y/ }));
    expect(onSelect).toHaveBeenCalledWith({ id: 6, name: "charizard", megaStone: "charizardite-y" });
  });

  it("reports a plain pick without a stone", async () => {
    const { input, onSelect } = await search("gholdengo");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith({ id: 1000, name: "gholdengo" });
  });

  it("shows the Mega's name while Mega Evolved", () => {
    renderApp(
      <PokemonPicker value={{ id: 6, name: "charizard", megaStone: "charizardite-y" }} onSelect={() => {}} />,
    );
    expect(screen.getByRole("combobox")).toHaveValue("Mega Charizard Y");
  });

  it("still names a saved Pokémon the regulation doesn't allow", () => {
    renderApp(<PokemonPicker value={{ id: 466, name: "electivire" }} onSelect={() => {}} />);
    expect(screen.getByRole("combobox")).toHaveValue("Electivire");
  });

  it("keeps the input focused when the list or its scrollbar is pressed", () => {
    openPicker();
    // fireEvent returns false when the handler called preventDefault().
    expect(fireEvent.mouseDown(screen.getByRole("listbox"))).toBe(false);
  });

  describe("placement", () => {
    const at = (top: number) => {
      jest.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
        left: 100,
        top,
        bottom: top + 48,
        width: 500,
      } as DOMRect);
    };
    afterEach(() => jest.restoreAllMocks());

    // The editor card clips its overflow; an empty slot is barely taller than the field.
    it("floats over the page at the field's width, so the card can't cut it off", () => {
      at(200);
      openPicker();
      const list = screen.getByRole("listbox");
      expect(list).toHaveClass("fixed");
      expect(list).not.toHaveClass("absolute");
      expect(list).toHaveStyle({ left: "100px", top: "254px", width: "500px", maxHeight: "288px" });
    });

    it("opens above the field when there is more room there", () => {
      at(window.innerHeight - 100);
      openPicker();
      expect(screen.getByRole("listbox")).toHaveStyle({ bottom: "106px", maxHeight: "288px" });
    });
  });

  it("scrolls the highlighted option into view on arrow keys", () => {
    const scrollIntoView = jest.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
    const { input } = openPicker();
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
  });
});
