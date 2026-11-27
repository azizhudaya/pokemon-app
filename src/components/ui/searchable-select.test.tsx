import { fireEvent, render, screen } from "@testing-library/react";
import { SearchableSelect } from "./searchable-select";

const OPTIONS = Array.from({ length: 80 }, (_, i) => ({ value: `m${i}`, label: `Move ${i}` }));

function openSelect() {
  render(<SearchableSelect label="Move 1" value="" options={OPTIONS} onChange={() => {}} />);
  fireEvent.focus(screen.getByRole("combobox"));
}

describe("SearchableSelect list", () => {
  it("keeps the input focused when the list or its scrollbar is pressed", () => {
    openSelect();
    expect(fireEvent.mouseDown(screen.getByRole("listbox"))).toBe(false);
  });

  it("scrolls the highlighted option into view on arrow keys", () => {
    const scrollIntoView = jest.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
    openSelect();
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
  });
});
