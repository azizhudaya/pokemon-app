/** Saved teams that the active regulation doesn't fully allow. */
import "@testing-library/jest-dom";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { slot } from "@/data/templates";
import { CHAMPIONS_TEMPLATES } from "@/data/templates/champions-templates";
import { championsTeamStore } from "@/store/team-store";
import { useUiStore } from "@/store/ui-store";
import { loadTestRegulation } from "@/test-utils/regulation";
import { renderApp } from "@/test-utils/render";
import { TestBuilder } from "@/test-utils/builder";
import { TeamBuilder } from "./team-builder";

beforeAll(() => loadTestRegulation());
beforeEach(() => {
  championsTeamStore("m-c").getState().clearTeam();
  useUiStore.setState({ editingSlot: null, rosterView: "moves" });
});

const store = () => championsTeamStore("m-c").getState();
const card = (name: string) => screen.getByRole("article", { name });

const electivire = slot({
  speciesId: 466,
  speciesName: "electivire",
  ability: "motor-drive",
  item: "assault-vest",
  moves: ["wild-charge", "ice-punch", "earthquake", "cross-chop"],
});
const incineroar = slot({
  speciesId: 727,
  speciesName: "incineroar",
  ability: "intimidate",
  item: "safety-goggles",
  moves: ["fake-out", "flare-blitz", "knock-off", "parting-shot"],
});

describe("flags on the team card", () => {
  it("flags an illegal Pokémon and keeps its build on show", () => {
    store().loadTeam([electivire]);
    renderApp(<TeamBuilder />);
    const view = within(card("Electivire"));
    expect(view.getByText("Not legal in Reg M-C")).toBeInTheDocument();
    expect(view.getByText("Motor Drive")).toBeInTheDocument();
    expect(view.getByText("Assault Vest")).toBeInTheDocument();
    expect(view.getByText("Wild Charge")).toBeInTheDocument();
    expect(store().roster[0]).toEqual(electivire);
  });

  it("flags only the illegal move and item of a legal Pokémon", () => {
    store().loadTeam([incineroar]);
    renderApp(<TeamBuilder />);
    const view = within(card("Incineroar"));
    const flagged = view.getAllByTitle("Not legal in Reg M-C").map((el) => el.textContent);
    expect(flagged).toEqual([
      expect.stringContaining("Safety Goggles"),
      expect.stringContaining("Knock Off"),
    ]);
    // The flag is also text, not just colour.
    for (const text of flagged) expect(text).toContain("not legal in Reg M-C");
    expect(view.getByText("Fake Out").closest("[title='Not legal in Reg M-C']")).toBeNull();
  });

  it("says why there are no stats for an illegal Pokémon", () => {
    useUiStore.setState({ rosterView: "stats" });
    store().loadTeam([electivire]);
    renderApp(<TeamBuilder />);
    expect(screen.getByText("No stats: not legal in Reg M-C")).toBeInTheDocument();
  });
});

describe("editing a flagged slot", () => {
  const edit = async (saved: typeof electivire) => {
    store().loadTeam([saved]);
    renderApp(<TestBuilder />);
    await userEvent.click(screen.getByRole("button", { name: /^Edit / }));
    const editor = screen.getByRole("region", { name: /^Edit / });
    return within(editor);
  };

  it("explains an illegal Pokémon and shows the saved build", async () => {
    const editor = await edit(electivire);
    expect(editor.getByRole("status", { name: "Build problems" })).toHaveTextContent(
      "Electivire isn't legal in Reg M-C",
    );
    expect(editor.getByLabelText("Ability")).toHaveValue("Motor Drive");
    expect(editor.getByLabelText("Item")).toHaveValue("Assault Vest");
    expect(editor.getByLabelText("Moves")).toHaveValue("Wild Charge, Ice Punch, Earthquake, Cross Chop");
    expect(store().roster[0]).toEqual(electivire);
  });

  it("lists what is wrong with a legal Pokémon's build", async () => {
    const editor = await edit(incineroar);
    const notice = editor.getByRole("status", { name: "Build problems" });
    expect(notice).toHaveTextContent("Safety Goggles isn't available in Reg M-C");
    expect(notice).toHaveTextContent("Incineroar can't use Knock Off in Reg M-C");
    // The saved item stays visible in its field, not silently emptied.
    expect(editor.getByRole("combobox", { name: "Item" })).toHaveValue(
      "Safety Goggles (not legal in Reg M-C)",
    );
    expect(store().roster[0]).toEqual(incineroar);
  });

  it("removes an illegal Pokémon only when the player says so, from its card", async () => {
    store().loadTeam([electivire]);
    renderApp(<TestBuilder />);
    jest.spyOn(window, "confirm").mockReturnValue(true);
    await userEvent.click(screen.getByRole("button", { name: "More for Electivire" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Remove from team" }));
    expect(store().roster[0].speciesId).toBeNull();
    jest.restoreAllMocks();
  });
});

describe("loading saved data", () => {
  it("switches off a Mega Evolution the held item can't cause", () => {
    store().loadTeam([
      slot({ speciesId: 445, speciesName: "garchomp", item: "life-orb", megaEvolved: true }),
    ]);
    renderApp(<TeamBuilder />);
    expect(store().roster[0]).toMatchObject({ item: "life-orb", megaEvolved: false });
  });

  it.each(CHAMPIONS_TEMPLATES.map((t) => [t.name, t] as const))(
    "shows %s without losing any of it",
    (_name, template) => {
      store().loadTeam(template.slots);
      const loaded = store().roster;
      renderApp(<TeamBuilder />);
      expect(screen.getAllByRole("article")).toHaveLength(6);
      expect(store().roster).toEqual(loaded);
    },
  );
});
