import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReadOnlyField } from "./read-only-field";

describe("ReadOnlyField", () => {
  it("shows the value in a field named by its label", () => {
    render(<ReadOnlyField label="Ability" value="Drought" />);
    expect(screen.getByLabelText("Ability")).toHaveValue("Drought");
  });

  it("is disabled, so it can't be focused or typed into", async () => {
    render(<ReadOnlyField label="Ability" value="Drought" />);
    const input = screen.getByLabelText("Ability");
    expect(input).toBeDisabled();
    expect(input).toHaveAttribute("readonly");
    await userEvent.click(input);
    expect(input).not.toHaveFocus();
  });

  it("keeps the plain cursor, never the not-allowed one", () => {
    const { container } = render(<ReadOnlyField label="Ability" value="Drought" />);
    expect(screen.getByLabelText("Ability")).toHaveClass("cursor-default");
    expect(container.innerHTML).not.toContain("cursor-not-allowed");
    expect(container.querySelector(".field-locked")).toBeInTheDocument();
  });

  it("says why it is locked, and links the reason to the field", () => {
    render(<ReadOnlyField label="Ability" value="Drought" note="Set by the Mega form" />);
    expect(screen.getByText("Set by the Mega form")).toBeInTheDocument();
    expect(screen.getByLabelText("Ability")).toHaveAccessibleDescription("Set by the Mega form");
  });

  it("has no description at all without a reason", () => {
    const { container } = render(<ReadOnlyField label="Ability" value="Drought" />);
    expect(screen.getByLabelText("Ability")).not.toHaveAttribute("aria-describedby");
    expect(container.querySelector("p")).not.toBeInTheDocument();
  });

  it("hides the lock icon from screen readers", () => {
    const { container } = render(<ReadOnlyField label="Item" value="Charizardite Y" />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("renders the way to unlock it, and that stays clickable", async () => {
    const onRevert = jest.fn();
    render(
      <ReadOnlyField
        label="Item"
        value="Charizardite Y"
        action={
          <button type="button" onClick={onRevert}>
            Revert to base form
          </button>
        }
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Revert to base form" }));
    expect(onRevert).toHaveBeenCalledTimes(1);
  });
});
