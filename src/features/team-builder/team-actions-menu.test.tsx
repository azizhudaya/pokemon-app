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

describe("team actions menu names and look", () => {
  it("is named for team actions by default", async () => {
    const { user, trigger } = setup();
    await user.click(trigger);
    expect(screen.getByRole("menu", { name: "Team actions" })).toBeInTheDocument();
    expect(trigger).toHaveClass("btn");
  });

  it("takes its own button name, menu name and button look", async () => {
    render(
      <TeamActionsMenu
        label="Options"
        menuLabel="Pokémon options"
        triggerClassName="big-target"
        actions={[{ label: "Replace Pokémon", onSelect: () => {} }]}
      />,
    );
    const trigger = screen.getByRole("button", { name: "Options" });
    expect(trigger).toHaveClass("big-target");
    expect(trigger).not.toHaveClass("btn");
    expect(screen.queryByRole("button", { name: "More team actions" })).not.toBeInTheDocument();
    await userEvent.click(trigger);
    expect(screen.getByRole("menu", { name: "Pokémon options" })).toBeInTheDocument();
  });

  it("marks a danger action in the alert colour", async () => {
    const { user, trigger } = setup();
    await user.click(trigger);
    expect(screen.getByRole("menuitem", { name: "Clear team" })).toHaveClass("text-alert");
    expect(screen.getByRole("menuitem", { name: "Import or export" })).not.toHaveClass("text-alert");
  });
});

