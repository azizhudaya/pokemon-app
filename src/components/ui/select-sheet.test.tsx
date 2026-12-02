import "@testing-library/jest-dom";
import { render, screen, waitForElementToBeRemoved, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { SearchableSelect, type SearchableSelectOption } from "./searchable-select";
import { PHONE_QUERY } from "./select-sheet";

const original = window.matchMedia;
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: query === PHONE_QUERY,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
});
afterAll(() => {
  window.matchMedia = original;
});

const ABILITIES: SearchableSelectOption[] = [
  { value: "blaze", label: "Blaze" },
  { value: "solar-power", label: "Solar Power" },
];
const ITEMS: SearchableSelectOption[] = [
  { value: "", label: "No item" },
  ...["Life Orb", "Focus Sash", "Choice Scarf", "Choice Specs", "Sitrus Berry", "Leftovers", "Assault Vest", "Rocky Helmet"].map(
    (label) => ({ value: label.toLowerCase().replace(/ /g, "-"), label }),
  ),
];

function Harness({ label, options, initial }: { label: string; options: SearchableSelectOption[]; initial: string }) {
  const [value, setValue] = useState(initial);
  return <SearchableSelect label={label} value={value} options={options} onChange={setValue} clearable={false} />;
}

const sheet = (name: string) => screen.queryByRole("dialog", { name });

describe("dropdowns on a phone", () => {
  it("open as a bottom sheet from a button named by label and value", async () => {
    const user = userEvent.setup();
    render(<Harness label="Ability" options={ABILITIES} initial="blaze" />);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    const field = screen.getByRole("button", { name: "Ability Blaze" });
    await user.click(field);
    const dialog = sheet("Ability")!;
    expect(within(dialog).getByRole("option", { name: "Blaze" })).toHaveAttribute("aria-selected", "true");
    // Two options: no search field, and no Done button.
    expect(within(dialog).queryByRole("searchbox")).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Done" })).not.toBeInTheDocument();
  });

  it("pick an option and slide closed", async () => {
    const user = userEvent.setup();
    render(<Harness label="Ability" options={ABILITIES} initial="blaze" />);
    await user.click(screen.getByRole("button", { name: "Ability Blaze" }));
    await user.click(screen.getByRole("option", { name: "Solar Power" }));
    await waitForElementToBeRemoved(() => sheet("Ability"));
    expect(screen.getByRole("button", { name: "Ability Solar Power" })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
  });

  it("offer search on long lists, and Escape clears it before closing", async () => {
    const user = userEvent.setup();
    render(<Harness label="Item" options={ITEMS} initial="" />);
    await user.click(screen.getByRole("button", { name: "Item No item" }));
    const search = screen.getByRole("searchbox", { name: "Search item" });
    await user.type(search, "choice");
    await screen.findByText((_, el) => el?.getAttribute("role") === "listbox" && el.children.length === 2);
    await user.keyboard("{Escape}");
    expect(search).toHaveValue("");
    expect(sheet("Item")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitForElementToBeRemoved(() => sheet("Item"));
  });

  it("can be picked from the keyboard", async () => {
    const user = userEvent.setup();
    render(<Harness label="Ability" options={ABILITIES} initial="blaze" />);
    await user.click(screen.getByRole("button", { name: "Ability Blaze" }));
    screen.getByRole("option", { name: "Blaze" }).focus();
    await user.keyboard("{ArrowDown}{Enter}");
    await waitForElementToBeRemoved(() => sheet("Ability"));
    expect(screen.getByRole("button", { name: "Ability Solar Power" })).toBeInTheDocument();
  });

  it("close with the handle without changing the value", async () => {
    const user = userEvent.setup();
    render(<Harness label="Ability" options={ABILITIES} initial="blaze" />);
    await user.click(screen.getByRole("button", { name: "Ability Blaze" }));
    await user.click(screen.getByRole("button", { name: "Close ability" }));
    await waitForElementToBeRemoved(() => sheet("Ability"));
    expect(screen.getByRole("button", { name: "Ability Blaze" })).toBeInTheDocument();
  });
});
