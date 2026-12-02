import "@testing-library/jest-dom";
import { act, fireEvent, render, screen, waitForElementToBeRemoved, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { getLegalMoves, getRemovedMoves, type RegulationDex } from "@/lib/regulation";
import { loadTestRegulation } from "@/test-utils/regulation";
import { MovePicker } from "./move-picker";

let dex: RegulationDex;
beforeAll(async () => {
  dex = await loadTestRegulation();
});

const idOf = (slug: string) => dex.species.find((s) => s.slug === slug)!.id;
const onChange = jest.fn();
const scrollIntoView = jest.fn();
beforeEach(() => {
  onChange.mockClear();
  window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
});

function Harness({ species, saved, illegal = [] }: { species: string; saved: string[]; illegal?: string[] }) {
  const [value, setValue] = useState(saved);
  return (
    <>
      <MovePicker
        moves={getLegalMoves(dex, idOf(species))}
        removed={getRemovedMoves(dex, idOf(species))}
        value={value}
        illegal={illegal.filter((m) => value.includes(m))}
        regulation="Reg M-C"
        moveInfo={(slug) => dex.moves.get(slug)}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
      />
      <button type="button">elsewhere</button>
    </>
  );
}

function setup(species = "charizard", saved: string[] = [], illegal: string[] = []) {
  const user = userEvent.setup();
  render(<Harness species={species} saved={saved} illegal={illegal} />);
  return user;
}

const input = () => screen.getByRole("combobox", { name: "Moves" });
const options = () => screen.queryAllByRole("option");
const option = (name: string) => screen.getByRole("option", { name: new RegExp(`^${name},`) });
// The "show hidden moves" row is an option too, but has no aria-label.
const names = () => options().map((o) => o.getAttribute("aria-label")?.split(",")[0]);
const active = () => document.getElementById(input().getAttribute("aria-activedescendant") ?? "");
const activeName = () => active()?.getAttribute("aria-label")?.split(",")[0];
const chips = () =>
  screen.queryAllByRole("button", { name: /^Remove / }).map((b) => b.getAttribute("aria-label"));
const popover = () => screen.queryByRole("listbox");

describe("field", () => {
  it("shows a count and asks for moves when empty", () => {
    setup();
    expect(screen.getByText("0/4")).toHaveAttribute("aria-live", "polite");
    expect(input()).toHaveAttribute("placeholder", "Add up to 4 moves");
    expect(input()).toHaveAttribute("aria-expanded", "false");
    expect(popover()).not.toBeInTheDocument();
  });

  it("shows saved moves as chips in slot order", () => {
    setup("charizard", ["protect", "heat-wave"]);
    expect(screen.getByText("2/4")).toBeInTheDocument();
    expect(chips()).toEqual(["Remove Protect", "Remove Heat Wave"]);
    expect(screen.getByText(", Normal type")).toBeInTheDocument();
    expect(input()).toHaveAttribute("placeholder", "Search moves…");
  });

  it("removes a chip and shifts the rest up, without opening the list", async () => {
    const user = setup("charizard", ["protect", "heat-wave", "air-slash"]);
    await user.click(screen.getByRole("button", { name: "Remove Protect" }));
    expect(onChange).toHaveBeenLastCalledWith(["heat-wave", "air-slash"]);
    expect(popover()).not.toBeInTheDocument();
  });
});

describe("list", () => {
  it("lists legal moves by type, then name", async () => {
    const user = setup();
    await user.click(input());
    expect(input()).toHaveAttribute("aria-expanded", "true");
    expect(input()).toHaveAttribute("aria-controls", popover()!.id);
    expect(popover()).toHaveAttribute("aria-multiselectable", "true");
    expect(names()).toEqual(getLegalMoves(dex, 6).map((m) => m.displayName));
  });

  it("shows only the type icon and name in a row", async () => {
    const user = setup();
    await user.click(input());
    const heatWave = option("Heat Wave");
    expect(heatWave.textContent).toBe("Heat Wave");
    expect(within(heatWave).getAllByRole("img", { hidden: true })).toHaveLength(1);
    expect(within(heatWave).getByLabelText("Fire type")).toBeInTheDocument();
    // No column header above the rows: the details live in the footer.
    const list = popover()!.parentElement!;
    for (const column of ["Cat", "Pow", "Acc", "PP"]) {
      expect(within(list).queryByText(column, { exact: true })).not.toBeInTheDocument();
    }
    // Screen readers still get everything with the option.
    expect(heatWave).toHaveAccessibleName(
      "Heat Wave, Fire, Special, power 95, accuracy 90, 12 PP. 10% chance to burn the foe(s).",
    );
  });
});

describe("details footer", () => {
  const footer = () => screen.getByTestId("move-footer");

  it("shows everything about the hovered move, hidden from screen readers", async () => {
    const user = setup();
    await user.click(input());
    await user.hover(option("Heat Wave"));
    expect(footer()).toHaveAttribute("aria-hidden", "true");
    for (const text of ["Heat Wave", "Special", "Pow 95", "Acc 90", "PP 12", "10% chance to burn"]) {
      expect(footer()).toHaveTextContent(text);
    }
    await user.hover(option("Protect"));
    for (const text of ["Protect", "Status", "Pow —", "Acc —", "PP 8"]) {
      expect(footer()).toHaveTextContent(text);
    }
  });

  it("follows the keyboard highlight", async () => {
    const user = setup();
    await user.click(input());
    expect(footer()).toHaveTextContent(activeName()!);
    await user.hover(option("Heat Wave"));
    await user.keyboard("{ArrowDown}");
    expect(activeName()).not.toBe("Heat Wave");
    expect(footer()).toHaveTextContent(activeName()!);
  });

  it("also describes a move that can't be picked, without highlighting it", async () => {
    const legal = getLegalMoves(dex, 6);
    const picked = [0, 2, 4, 6].map((i) => legal[i].name);
    const user = setup("charizard", picked);
    await user.click(input());
    await user.hover(option(legal[1].displayName));
    expect(footer()).toHaveTextContent(legal[1].displayName);
    expect(activeName()).toBe(legal[0].displayName);
    await user.keyboard("{ArrowDown}");
    expect(footer()).toHaveTextContent(legal[2].displayName);
  });
});

describe("picking", () => {
  it("toggles with a click, keeps the list open and fills slots in order", async () => {
    const user = setup();
    await user.click(input());
    await user.click(option("Protect"));
    await user.click(option("Heat Wave"));
    expect(onChange).toHaveBeenLastCalledWith(["protect", "heat-wave"]);
    expect(popover()).toBeInTheDocument();
    expect(option("Protect")).toHaveAttribute("aria-selected", "true");
    await user.click(option("Protect"));
    expect(onChange).toHaveBeenLastCalledWith(["heat-wave"]);
    expect(option("Protect")).toHaveAttribute("aria-selected", "false");
  });

  it("clears the search after a pick with Enter, keeping the list open on that move", async () => {
    const user = setup();
    await user.type(input(), "heat wave");
    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(["heat-wave"]);
    expect(input()).toHaveValue("");
    expect(popover()).toBeInTheDocument();
    expect(names()).toEqual(getLegalMoves(dex, 6).map((m) => m.displayName));
    expect(activeName()).toBe("Heat Wave");
    // Ready for the next search straight away.
    await user.type(input(), "air");
    expect(names().slice(0, 2)).toEqual(["Air Cutter", "Air Slash"]);
  });

  it("clears the search after a pick with a click", async () => {
    const user = setup();
    await user.type(input(), "protect");
    await user.click(option("Protect"));
    expect(onChange).toHaveBeenLastCalledWith(["protect"]);
    expect(input()).toHaveValue("");
    expect(input()).toHaveFocus();
  });

  it("keeps the search when revealing hidden moves", async () => {
    const user = setup("archaludon");
    await user.type(input(), "coat");
    await user.click(screen.getByRole("option", { name: /moves not legal in this regulation are hidden/ }));
    expect(input()).toHaveValue("coat");
  });

  it("stops at four moves and skips the rest with the arrows", async () => {
    const legal = getLegalMoves(dex, 6);
    const picked = [0, 2, 4, 6].map((i) => legal[i].name);
    const user = setup("charizard", picked);
    await user.click(input());
    expect(screen.getByText("4 moves picked. Remove one to add another.")).toBeInTheDocument();
    const unpicked = option(legal[1].displayName);
    expect(unpicked).toHaveAttribute("aria-disabled", "true");
    await user.click(unpicked);
    expect(onChange).not.toHaveBeenCalled();
    expect(activeName()).toBe(legal[0].displayName);
    await user.keyboard("{ArrowDown}");
    expect(activeName()).toBe(legal[2].displayName);
  });

  it("removes the last chip with Backspace on an empty query", async () => {
    const user = setup("charizard", ["protect", "heat-wave"]);
    await user.type(input(), "a{Backspace}");
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard("{Backspace}");
    expect(onChange).toHaveBeenLastCalledWith(["protect"]);
  });
});

describe("keyboard", () => {
  it("moves with arrows, Home, End and page keys, scrolling into view", async () => {
    const legal = getLegalMoves(dex, 6).map((m) => m.displayName);
    const user = setup();
    await user.click(input());
    expect(activeName()).toBe(legal[0]);
    await user.keyboard("{PageDown}");
    expect(activeName()).toBe(legal[7]);
    await user.keyboard("{ArrowUp}");
    expect(activeName()).toBe(legal[6]);
    await user.keyboard("{End}");
    expect(activeName()).toBe(legal.at(-1));
    await user.keyboard("{Home}");
    expect(activeName()).toBe(legal[0]);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
  });

  it("clears the query on the first Escape and closes on the second", async () => {
    const user = setup();
    await user.type(input(), "heat");
    expect(fireEvent.keyDown(input(), { key: "Escape" })).toBe(false);
    expect(input()).toHaveValue("");
    expect(popover()).toBeInTheDocument();
    expect(fireEvent.keyDown(input(), { key: "Escape" })).toBe(false);
    expect(popover()).not.toBeInTheDocument();
    // Closed, Escape belongs to whatever is around the picker.
    expect(fireEvent.keyDown(input(), { key: "Escape" })).toBe(true);
  });

  it("reopens with ArrowDown", async () => {
    const user = setup();
    await user.click(input());
    await user.keyboard("{Escape}{ArrowDown}");
    expect(popover()).toBeInTheDocument();
  });

  it("closes on Tab and on an outside click", async () => {
    const user = setup();
    await user.click(input());
    await user.tab();
    expect(popover()).not.toBeInTheDocument();
    await user.click(input());
    expect(popover()).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "elsewhere" }));
    expect(popover()).not.toBeInTheDocument();
  });
});

describe("search", () => {
  it("ranks matches by name first", async () => {
    const user = setup();
    await user.type(input(), "fire");
    expect(names()[0]).toMatch(/^Fire /);
  });

  it("says when nothing matches", async () => {
    const user = setup();
    await user.type(input(), "xyz");
    expect(options()).toHaveLength(0);
    expect(screen.getByText('No moves match "xyz"')).toBeInTheDocument();
  });
});

describe("moves the regulation removed", () => {
  const reveal = () =>
    screen.getByRole("option", { name: /2 moves not legal in this regulation are hidden/ });

  it("hides them until asked, then shows them disabled", async () => {
    const user = setup("archaludon");
    await user.click(input());
    expect(names()).not.toContain("Metal Burst");
    await user.click(reveal());
    const metalBurst = option("Metal Burst");
    expect(metalBurst).toHaveAttribute("aria-disabled", "true");
    expect(metalBurst).toHaveAttribute("title", "Not legal in Reg M-C");
    expect(metalBurst).toHaveAccessibleName(/not legal in Reg M-C/);
    await user.click(metalBurst);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByTestId("move-footer")).toHaveTextContent("Not legal in Reg M-C");
  });

  it("drops the footer when no move can be highlighted", async () => {
    const user = setup("archaludon");
    await user.click(input());
    await user.click(reveal());
    await user.type(input(), "mirror coat");
    expect(options()).toHaveLength(1);
    expect(screen.queryByTestId("move-footer")).not.toBeInTheDocument();
  });

  it("can be revealed from the keyboard", async () => {
    const user = setup("archaludon");
    await user.click(input());
    await user.keyboard("{End}{Enter}");
    expect(names()).toContain("Metal Burst");
  });

  it("flags a saved illegal move on its chip, and lets it be removed", async () => {
    const user = setup("archaludon", ["metal-burst", "protect"], ["metal-burst"]);
    const chip = screen.getByRole("button", { name: "Remove Metal Burst" }).closest("li")!;
    expect(chip).toHaveAttribute("title", "Not legal in Reg M-C");
    expect(chip).toHaveTextContent("not legal in Reg M-C");
    await user.click(screen.getByRole("button", { name: "Remove Metal Burst" }));
    expect(onChange).toHaveBeenLastCalledWith(["protect"]);
  });

  it("names a saved move it knows nothing about", () => {
    setup("charizard", ["made-up-move"], ["made-up-move"]);
    expect(chips()).toEqual(["Remove Made Up Move"]);
  });
});

describe("on a phone", () => {
  const original = window.matchMedia;
  beforeAll(() => {
    window.matchMedia = ((query: string) => ({
      matches: query === "(max-width: 640px)",
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
  });
  afterAll(() => {
    window.matchMedia = original;
  });

  const opener = () => screen.getByRole("button", { name: /Edit moves|Add up to 4 moves/ });
  const sheet = () => screen.queryByRole("dialog", { name: "Moves" });

  it("shows chips when closed and opens a bottom sheet", async () => {
    const user = setup("charizard", ["heat-wave"]);
    expect(chips()).toEqual(["Remove Heat Wave"]);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    await user.click(opener());
    expect(within(sheet()!).getByRole("heading")).toHaveTextContent("Moves 1/4");
    expect(within(sheet()!).getByRole("combobox")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");
    expect(option("Heat Wave").textContent).toBe("Heat Wave");
    expect(within(sheet()!).getByTestId("move-footer")).toBeInTheDocument();
  });

  it("describes the tapped move at the bottom of the sheet", async () => {
    const user = setup();
    await user.click(opener());
    await user.click(option("Heat Wave"));
    const footer = within(sheet()!).getByTestId("move-footer");
    for (const text of ["Heat Wave", "Special", "Pow 95", "Acc 90", "PP 12", "10% chance to burn"]) {
      expect(footer).toHaveTextContent(text);
    }
  });

  it("has no Done button and closes by tapping the handle, restoring scroll", async () => {
    const user = setup();
    await user.click(opener());
    await user.click(option("Protect"));
    expect(screen.queryByRole("button", { name: "Done" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close moves" }));
    await waitForElementToBeRemoved(sheet);
    expect(document.body.style.overflow).toBe("");
    expect(chips()).toEqual(["Remove Protect"]);
  });

  it("closes with Escape after clearing the query", async () => {
    const user = setup();
    await user.click(opener());
    await user.type(screen.getByRole("combobox"), "heat");
    await user.keyboard("{Escape}");
    expect(sheet()).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitForElementToBeRemoved(sheet);
  });

  it("keeps Tab inside the sheet", async () => {
    const user = setup();
    await user.click(opener());
    for (let i = 0; i < 4; i += 1) {
      await user.tab();
      expect(sheet()).toContainElement(document.activeElement as HTMLElement);
    }
  });

  it("sizes itself to the visible area above the keyboard", async () => {
    const listeners: (() => void)[] = [];
    const viewport = {
      height: 400,
      offsetTop: 0,
      addEventListener: (_: string, listener: () => void) => listeners.push(listener),
      removeEventListener: () => {},
    };
    Object.defineProperty(window, "visualViewport", { configurable: true, value: viewport });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
    const user = setup();
    await user.click(opener());
    const panel = screen.getByTestId("move-sheet");
    expect(panel).toHaveStyle({ height: "340px", bottom: "400px" });
    viewport.height = 800;
    act(() => listeners.forEach((listener) => listener()));
    expect(panel).toHaveStyle({ height: "680px", bottom: "0px" });
    Object.defineProperty(window, "visualViewport", { configurable: true, value: undefined });
  });
});
