import "@testing-library/jest-dom";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { renderApp } from "@/test-utils/render";
import { loadTestRegulation } from "@/test-utils/regulation";
import { PHONE_QUERY } from "@/components/ui/select-sheet";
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

describe("PokemonPickerDialog on a phone", () => {
  const original = window.matchMedia;
  beforeEach(() => {
    window.matchMedia = ((query: string) => ({
      matches: query === PHONE_QUERY,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = original;
  });

  it("is a bottom sheet with the same title, not the centred dialog", () => {
    renderApp(<PokemonPickerDialog title="Replace Garchomp" current={null} onPick={() => {}} onClose={() => {}} />);
    expect(screen.getByRole("dialog", { name: "Replace Garchomp" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search replace garchomp" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Pokémon search" })).not.toBeInTheDocument();
  });

  it("reports the picked Pokémon, with its stone for a Mega", async () => {
    const onPick = jest.fn();
    renderApp(<PokemonPickerDialog title="Add a Pokémon" current={null} onPick={onPick} onClose={() => {}} />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "mega charizard y" } });
    fireEvent.click(await screen.findByRole("option", { name: /Mega Charizard Y/ }));
    expect(onPick).toHaveBeenCalledWith({ id: 6, name: "charizard", megaStone: "charizardite-y" });
  });

  it("disables taken Pokémon in the sheet too, with the reason", async () => {
    const onPick = jest.fn();
    renderApp(
      <PokemonPickerDialog
        title="Add a Pokémon"
        current={null}
        taken={new Set([445])}
        onPick={onPick}
        onClose={() => {}}
      />,
    );
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "garchomp" } });
    // Same icon-and-hover-text treatment as the dialog.
    const first = (await screen.findAllByText("Already on your team", {}, { timeout: 3000 }))[0];
    expect(first.closest('[role="option"]')!.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(first).toHaveClass("opacity-0", "pointer-events-none");
    // Garchomp and its two Megas: all three share #445.
    const notes = await screen.findAllByText("Already on your team", {}, { timeout: 3000 });
    expect(notes).toHaveLength(3);
    for (const note of notes) {
      const option = note.closest('[role="option"]')!;
      expect(option).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(option);
    }
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "gholdengo" } });
    fireEvent.click(await screen.findByRole("option", { name: /Gholdengo/ }));
    expect(onPick).toHaveBeenCalledWith({ id: 1000, name: "gholdengo" });
  });

  it("marks the current Pokémon as the selected option", () => {
    renderApp(
      <PokemonPickerDialog
        title="Replace Gholdengo"
        current={{ id: 1000, name: "gholdengo" }}
        onPick={() => {}}
        onClose={() => {}}
      />,
    );
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent("Gholdengo");
  });
});

describe("PokemonPickerDialog with Pokémon already taken", () => {
  const taken = new Set([445]);
  const withTaken = () => {
    const onPick = jest.fn();
    renderApp(
      <PokemonPickerDialog title="Add a Pokémon" current={null} taken={taken} onPick={onPick} onClose={() => {}} />,
    );
    return onPick;
  };

  const takenRow = () =>
    screen.getAllByRole("option").find((o) => o.textContent === "GarchompAlready on your team#445")!;

  it("disables each taken Pokémon and its Megas, by Pokédex number", () => {
    withTaken();
    const disabled = screen.getAllByRole("option").filter((o) => o.getAttribute("aria-disabled") === "true");
    expect(disabled.map((o) => o.textContent)).toEqual([
      "GarchompAlready on your team#445",
      "Mega GarchompAlready on your team#445",
      "Mega Garchomp ZAlready on your team#445",
    ]);
  });

  it("doesn't pick a disabled one", () => {
    const onPick = withTaken();
    fireEvent.click(takenRow());
    expect(onPick).not.toHaveBeenCalled();
  });

  it("marks a taken row with an icon; the reason is hover text, not inline text", () => {
    withTaken();
    const row = takenRow();
    expect(row.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    const reason = within(row).getByText("Already on your team");
    // Out of sight until the row is hovered, but still there for screen readers.
    expect(reason).toHaveClass("opacity-0", "group-hover/row:opacity-100", "pointer-events-none");
    expect(row).toHaveClass("group/row");
  });

  it("shows no icon and no reason on a Pokémon that is free", () => {
    withTaken();
    const free = screen.getAllByRole("option").find((o) => o.textContent?.startsWith("Gholdengo"))!;
    expect(free.querySelector("svg")).not.toBeInTheDocument();
    expect(within(free).queryByText("Already on your team")).not.toBeInTheDocument();
  });

  it("keeps the plain cursor on disabled rows", () => {
    withTaken();
    const row = takenRow();
    expect(row).toHaveClass("cursor-default");
    expect(row).not.toHaveClass("cursor-not-allowed");
  });
});

