import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TeamActionsMenu } from "./team-actions-menu";

function setup() {
  const onImport = jest.fn();
  const onClear = jest.fn();
  render(
    <TeamActionsMenu
      actions={[
        { label: "Import or export", onSelect: onImport },
        { label: "Clear team", onSelect: onClear, danger: true },
      ]}
    />,
  );
  return { user: userEvent.setup(), onImport, onClear, trigger: screen.getByRole("button", { name: "More team actions" }) };
}

describe("team actions menu", () => {
  it("opens on the first item and runs the one picked", async () => {
    const { user, onClear, trigger } = setup();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: "Import or export" })).toHaveFocus();
    await user.click(screen.getByRole("menuitem", { name: "Clear team" }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("moves with arrow keys and closes on Escape, back on the trigger", async () => {
    const { user, trigger } = setup();
    await user.click(trigger);
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Clear team" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Import or export" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes on a press outside", async () => {
    const { user, trigger } = setup();
    await user.click(trigger);
    await user.click(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
