import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import ScarletVioletPage from "@/app/scarlet-violet/page";
import { SharedTeamBanner } from "@/features/share/shared-team-banner";
import { TeraTypeSelect } from "@/features/team-builder/tera-type-select";
import { encodeTeam } from "@/lib/share/team-codec";
import { createEmptySlot } from "@/store/team-store";
import { getLoadedRegulation } from "@/lib/regulation/use-regulation-data";
import { loadTestRegulation } from "@/test-utils/regulation";
import { AppHeader } from "./app-header";

const replace = jest.fn();
jest.mock("next/navigation", () => ({
  usePathname: () => "/champions",
  useRouter: () => ({ replace }),
}));

afterEach(() => {
  window.location.hash = "";
  window.history.replaceState(null, "", "/");
  localStorage.clear();
  replace.mockClear();
});

describe("Champions-only shell", () => {
  it("has no game switch in the header", async () => {
    await loadTestRegulation();
    render(<AppHeader />);
    expect(screen.queryByRole("link", { name: /scarlet/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Game" })).not.toBeInTheDocument();
  });

  it("marks the loaded regulation in the regulation switch", async () => {
    await loadTestRegulation();
    render(<AppHeader />);
    const group = screen.getByRole("group", { name: "Regulation set" });
    expect(within(group).getByRole("button", { name: "M-C" })).toHaveAttribute("aria-pressed", "true");
    expect(within(group).getByRole("button", { name: "M-D" })).toHaveAttribute("aria-pressed", "false");
    expect(within(group).queryByRole("button", { name: "M-B" })).not.toBeInTheDocument();
  });

  it("switches regulation, remembers it and puts it in the address bar", async () => {
    await loadTestRegulation();
    render(<AppHeader />);
    fireEvent.click(screen.getByRole("button", { name: "M-D" }));
    await waitFor(() => expect(getLoadedRegulation()?.info.id).toBe("m-d"));
    expect(screen.getByRole("button", { name: "M-D" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "M-C" }));
    await waitFor(() => expect(getLoadedRegulation()?.info.id).toBe("m-c"));
    expect(new URLSearchParams(window.location.search).get("reg")).toBe("m-c");
    expect(JSON.parse(localStorage.getItem("vgc-analyzer:regulation")!)).toMatchObject({ id: "m-c" });
  });

  it("redirects /scarlet-violet to Champions, keeping a share link's fragment", () => {
    window.location.hash = "#t=abc";
    render(<ScarletVioletPage />);
    expect(replace).toHaveBeenCalledWith("/champions#t=abc");
  });

  it("explains a Scarlet & Violet share link instead of linking back", () => {
    const slot = { ...createEmptySlot(), speciesId: 987, speciesName: "flutter-mane" };
    window.location.hash = `#t=${encodeTeam([slot], "sv")}`;
    render(<SharedTeamBanner />);
    expect(screen.getByRole("status")).toHaveTextContent(/Scarlet & Violet.*isn't available/);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dismiss" })).toBeInTheDocument();
  });

  it("hides the Tera Type field", () => {
    const { container } = render(<TeraTypeSelect value="fairy" onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
