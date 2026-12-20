import "@testing-library/jest-dom";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { championsTeamStore } from "@/store/team-store";
import { useUiStore } from "@/store/ui-store";
import { loadTestRegulation } from "@/test-utils/regulation";
import { renderApp } from "@/test-utils/render";
import { TestBuilder } from "@/test-utils/builder";
import { openEditor } from "./edit-screen";

beforeAll(() => loadTestRegulation());
beforeEach(() => {
  championsTeamStore("m-c").getState().clearTeam();
  useUiStore.setState({ editingSlot: null });
  window.history.replaceState(null, "");
});

const store = () => championsTeamStore("m-c").getState();
const editor = () => screen.queryByRole("region", { name: /^Edit / });
const teamPage = () => screen.getByTestId("team-page");
const garchomp = { id: 445, name: "garchomp" };

/** jsdom's pointer events drop coordinates, so build them on MouseEvent. */
function touch(target: Element, type: string, clientX: number, timeStamp: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX });
  Object.defineProperties(event, {
    pointerId: { value: 1 },
    pointerType: { value: "touch" },
    timeStamp: { value: timeStamp },
  });
  act(() => {
    target.dispatchEvent(event);
  });
}

function swipe(page: HTMLElement, to: number, ms: number) {
  const edge = page.querySelector(".touch-none.fixed") as HTMLElement;
  touch(edge, "pointerdown", 4, 1000);
  touch(edge, "pointermove", to, 1000 + ms);
  touch(edge, "pointerup", to, 1000 + ms);
}

async function openGarchomp() {
  store().setSpecies(0, garchomp);
  renderApp(<TestBuilder />);
  await userEvent.click(screen.getByRole("button", { name: "Edit Garchomp" }));
  return screen.getByRole("region", { name: "Edit Garchomp" });
}

describe("opening the editor", () => {
  it("covers the team with one Pokémon's editor", async () => {
    const page = await openGarchomp();
    expect(within(page).getByRole("button", { name: "Team" })).toBeInTheDocument();
    expect(within(page).getByRole("heading", { level: 1, name: "Garchomp" })).toBeInTheDocument();
    // Only this Pokémon: no strip to jump to the others, and no Done.
    expect(within(page).queryByRole("navigation")).not.toBeInTheDocument();
    expect(within(page).queryByRole("button", { name: "Done" })).not.toBeInTheDocument();
    // The team underneath is out of reach.
    expect(teamPage()).toHaveAttribute("inert");
  });

  it("adds a history entry, so the browser's back has something to undo", async () => {
    const before = window.history.length;
    await openGarchomp();
    expect(window.history.length).toBe(before + 1);
  });
});

describe("going back", () => {
  it("closes from the Back button and gives the team back", async () => {
    const page = await openGarchomp();
    await userEvent.click(within(page).getByRole("button", { name: "Team" }));
    await waitFor(() => expect(editor()).not.toBeInTheDocument());
    expect(teamPage()).not.toHaveAttribute("inert");
    expect(teamPage().style.transform).toBe("");
  });

  it("closes on Escape", async () => {
    await openGarchomp();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(editor()).not.toBeInTheDocument());
  });

  it("closes on the browser's back", async () => {
    await openGarchomp();
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
    });
    await waitFor(() => expect(editor()).not.toBeInTheDocument());
  });

  it("closes on a swipe from the left edge", async () => {
    const page = await openGarchomp();
    swipe(page, 900, 300);
        await waitFor(() => expect(editor()).not.toBeInTheDocument());
  });

  it("stays open after a short, slow swipe", async () => {
    const page = await openGarchomp();
    swipe(page, 40, 500);
        await new Promise((resolve) => setTimeout(resolve, 450));
    expect(editor()).toBeInTheDocument();
  });

  it("closes on its own when the slot is emptied elsewhere", async () => {
    await openGarchomp();
    act(() => store().clearTeam());
    await waitFor(() => expect(editor()).not.toBeInTheDocument());
  });
});

describe("choosing a Pokémon from the card", () => {
  it("fills an empty slot, then opens its editor", async () => {
    renderApp(<TestBuilder />);
    await userEvent.click(screen.getAllByRole("button", { name: "Add Pokémon" })[0]);
    const dialog = screen.getByRole("dialog", { name: "Add a Pokémon" });
    fireEvent.change(within(dialog).getByRole("combobox"), { target: { value: "gholdengo" } });
    fireEvent.click(await within(dialog).findByRole("option", { name: /Gholdengo/ }));
    expect(store().roster[0]).toMatchObject({ speciesId: 1000 });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Edit Gholdengo" })).toBeInTheDocument();
  });

  it("replaces a Pokémon from the card's menu; a Mega brings its stone", async () => {
    store().setSpecies(0, garchomp);
    renderApp(<TestBuilder />);
    await userEvent.click(screen.getByRole("button", { name: "More for Garchomp" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Replace Pokémon" }));
    const dialog = screen.getByRole("dialog", { name: "Replace Garchomp" });
    fireEvent.change(within(dialog).getByRole("combobox"), { target: { value: "mega charizard x" } });
    fireEvent.click(await within(dialog).findByRole("option", { name: /Mega Charizard X/ }));
    expect(store().roster[0]).toMatchObject({ speciesId: 6, item: "charizardite-x", megaEvolved: true });
    expect(screen.getByRole("region", { name: "Edit Mega Charizard X" })).toBeInTheDocument();
  });

  it("keeps the build when the same Pokémon is picked again", async () => {
    store().setSpecies(0, garchomp);
    store().setItem(0, "life-orb");
    renderApp(<TestBuilder />);
    await userEvent.click(screen.getByRole("button", { name: "More for Garchomp" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Replace Pokémon" }));
    const dialog = screen.getByRole("dialog", { name: "Replace Garchomp" });
    fireEvent.change(within(dialog).getByRole("combobox"), { target: { value: "garchomp" } });
    fireEvent.click(await within(dialog).findByRole("option", { name: /^Garchomp/ }));
    expect(store().roster[0]).toMatchObject({ speciesId: 445, item: "life-orb" });
  });

  it("opening the menu doesn't open the editor", async () => {
    store().setSpecies(0, garchomp);
    renderApp(<TestBuilder />);
    await userEvent.click(screen.getByRole("button", { name: "More for Garchomp" }));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(editor()).not.toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});

describe("replacing and deleting from the editor", () => {
  afterEach(() => jest.restoreAllMocks());

  it("replaces the Pokémon and stays in the editor", async () => {
    const page = await openGarchomp();
    await userEvent.click(within(page).getByRole("button", { name: "Options" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Replace Pokémon" }));
    const dialog = screen.getByRole("dialog", { name: "Replace Garchomp" });
    fireEvent.change(within(dialog).getByRole("combobox"), { target: { value: "gholdengo" } });
    fireEvent.click(await within(dialog).findByRole("option", { name: /Gholdengo/ }));
    expect(store().roster[0]).toMatchObject({ speciesId: 1000 });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Edit Gholdengo" })).toBeInTheDocument();
  });

  it("deletes the Pokémon and goes back to the team", async () => {
    const page = await openGarchomp();
    jest.spyOn(window, "confirm").mockReturnValue(true);
    await userEvent.click(within(page).getByRole("button", { name: "Options" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete Pokémon" }));
    expect(store().roster[0].speciesId).toBeNull();
    await waitFor(() => expect(editor()).not.toBeInTheDocument());
    expect(teamPage()).not.toHaveAttribute("inert");
  });

  it("opens a menu of options instead of loose buttons", async () => {
    const page = await openGarchomp();
    expect(within(page).queryByRole("button", { name: /^(Replace|Delete) Pokémon$/ })).not.toBeInTheDocument();
    await userEvent.click(within(page).getByRole("button", { name: "Options" }));
    expect(screen.getByRole("menu", { name: "Pokémon options" })).toBeInTheDocument();
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "Replace Pokémon",
      "Delete Pokémon",
    ]);
    // Escape closes the menu only, not the editor.
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(editor()).toBeInTheDocument();
  });

  it("keeps the Pokémon when the confirmation is declined", async () => {
    const page = await openGarchomp();
    jest.spyOn(window, "confirm").mockReturnValue(false);
    await userEvent.click(within(page).getByRole("button", { name: "Options" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete Pokémon" }));
    expect(store().roster[0].speciesId).toBe(445);
    expect(editor()).toBeInTheDocument();
  });
});

describe("history", () => {
  afterEach(() => jest.restoreAllMocks());

  it("undoes its own history entry once when Back is pressed", async () => {
    const page = await openGarchomp();
    const back = jest.spyOn(window.history, "back");
    await userEvent.click(within(page).getByRole("button", { name: "Team" }));
    expect(back).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(editor()).not.toBeInTheDocument());
  });

  it("doesn't add a second entry when another slot is opened from the editor", async () => {
    await openGarchomp();
    const length = window.history.length;
    act(() => openEditor(1));
    expect(window.history.length).toBe(length);
  });

  it("has nothing to undo when the browser already went back", async () => {
    await openGarchomp();
    window.history.replaceState(null, "");
    const back = jest.spyOn(window.history, "back");
    await userEvent.keyboard("{Escape}");
    expect(back).not.toHaveBeenCalled();
    await waitFor(() => expect(editor()).not.toBeInTheDocument());
  });
});

describe("focus and keys", () => {
  afterEach(() => jest.restoreAllMocks());

  it("gives focus back to the card that opened it", async () => {
    const page = await openGarchomp();
    const opener = screen.getByRole("button", { name: "Edit Garchomp", hidden: true });
    await userEvent.click(within(page).getByRole("button", { name: "Team" }));
    await waitFor(() => expect(editor()).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });

  it("lets Escape close an open picker without closing the editor", async () => {
    const page = await openGarchomp();
    await userEvent.click(within(page).getByRole("button", { name: "Options" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Replace Pokémon" }));
    expect(screen.getByRole("dialog", { name: "Replace Garchomp" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(editor()).toBeInTheDocument();
    expect(store().roster[0].speciesId).toBe(445);
  });

  it("locks page scrolling while open and frees it after", async () => {
    const page = await openGarchomp();
    expect(document.body.style.overflow).toBe("hidden");
    await userEvent.click(within(page).getByRole("button", { name: "Team" }));
    await waitFor(() => expect(editor()).not.toBeInTheDocument());
    expect(document.body.style.overflow).toBe("");
  });
});

describe("reduced motion", () => {
  const original = window.matchMedia;
  beforeEach(() => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = original;
  });

  it("opens in place, with no parked off-screen position to slide from", async () => {
    const page = await openGarchomp();
    expect(page.style.transform).toBe("");
  });

  it("closes at once instead of waiting for a slide", async () => {
    const page = await openGarchomp();
    await userEvent.click(within(page).getByRole("button", { name: "Team" }));
    expect(editor()).not.toBeInTheDocument();
  });
});
