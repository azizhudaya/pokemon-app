import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import ScarletVioletPage from "@/app/scarlet-violet/page";
import { SharedTeamBanner } from "@/features/share/shared-team-banner";
import { TeraTypeSelect } from "@/features/team-builder/tera-type-select";
import { encodeTeam } from "@/lib/share/team-codec";
import { createEmptySlot } from "@/store/team-store";
import { setRegulationDex } from "@/lib/regulation/use-regulation-data";
import { loadTestRegulation } from "@/test-utils/regulation";
import { AppHeader } from "./app-header";

const replace = jest.fn();
jest.mock("next/navigation", () => ({
  usePathname: () => "/champions",
  useRouter: () => ({ replace }),
}));

afterEach(() => {
  window.location.hash = "";
  replace.mockClear();
});

describe("Champions-only shell", () => {
  it("has no game switch in the header", async () => {
    await loadTestRegulation();
    render(<AppHeader />);
    expect(screen.queryByRole("link", { name: /scarlet/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Game" })).not.toBeInTheDocument();
  });

  it("shows the regulation of the loaded data", async () => {
    await loadTestRegulation();
    render(<AppHeader />);
    expect(screen.getByText("Reg M-C")).toBeInTheDocument();
  });

  it("loads the regulation on first use", async () => {
    setRegulationDex(null);
    render(<AppHeader />);
    expect(await screen.findByText(/^Reg M-[A-Z]$/)).toBeInTheDocument();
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
