import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { THEME_BOOT_SCRIPT, THEME_STORAGE_KEY } from "@/lib/theme";
import { ThemeSwitch } from "./theme-switch";

const root = document.documentElement;
const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  localStorage.clear();
  delete root.dataset.theme;
});

describe("theme switch", () => {
  it("is a single button that follows the system by default, pinning nothing", () => {
    render(<ThemeSwitch />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(root.dataset.theme).toBeUndefined();
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it("flips between dark and light on each press, and remembers it", async () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    const user = userEvent.setup();
    render(<ThemeSwitch />);
    await user.click(button("Switch to dark theme"));
    expect(root.dataset.theme).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    await user.click(button("Switch to light theme"));
    expect(root.dataset.theme).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("starts from a stored choice", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    render(<ThemeSwitch />);
    expect(button("Switch to light theme")).toBeInTheDocument();
  });
});

describe("theme boot script", () => {
  const boot = () => new Function(THEME_BOOT_SCRIPT)();

  it("applies a stored choice before the page paints", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    boot();
    expect(root.dataset.theme).toBe("dark");
  });

  it("ignores anything that isn't light or dark", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "<script>");
    boot();
    expect(root.dataset.theme).toBeUndefined();
  });
});
