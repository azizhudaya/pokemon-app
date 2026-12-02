import "@testing-library/jest-dom";
import { act, render, screen, waitFor, waitForElementToBeRemoved } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useUiStore } from "@/store/ui-store";
import type { TeamAnalytics } from "./use-team-analytics";
import { MobileAnalysis } from "./mobile-analysis";

let analytics: Partial<TeamAnalytics>;
jest.mock("./use-team-analytics", () => ({ useTeamAnalytics: () => analytics }));
// The panels have their own tests; here only the bar and sheet matter.
jest.mock("./analytics-column", () => ({
  AnalyticsPanels: () => <p>Analysis panels</p>,
}));

const coverage = (gaps: string[], totalOffensiveMoves = 8) => ({ countByType: {}, gaps, totalOffensiveMoves });
const rockAlert = { attackingType: "rock", count: 3, slotIndices: [0, 2, 3], severity: "critical" };

function setViewport(desktop: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: desktop && query === "(min-width: 1024px)",
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
}

const bar = () => screen.queryByRole("button", { name: /^Open analysis/ });
const sheet = () => screen.queryByRole("dialog", { name: "Analysis" });
const handle = () => screen.getByRole("button", { name: "Close analysis" });

// jsdom has no PointerEvent; a MouseEvent carries clientY and timeStamp well enough.
if (typeof window.PointerEvent === "undefined") {
  class PointerEventPolyfill extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
    }
  }
  window.PointerEvent = PointerEventPolyfill as unknown as typeof PointerEvent;
}

/** Press at `fromY`, move to `toY`, release; `ms` apart so speed stays low unless asked. */
function drag(el: Element, fromY: number, toY: number, ms = 50) {
  const pointer = (type: string, clientY: number, timeStamp: number) => {
    const event = new PointerEvent(type, { bubbles: true, clientY });
    Object.defineProperty(event, "timeStamp", { value: timeStamp });
    return event;
  };
  act(() => {
    el.dispatchEvent(pointer("pointerdown", fromY, 1000));
  });
  act(() => {
    el.dispatchEvent(pointer("pointermove", toY, 1000 + ms));
    el.dispatchEvent(pointer("pointerup", toY, 1000 + ms));
  });
}

beforeEach(() => {
  setViewport(false);
  useUiStore.setState({ analysisSheetOpen: false });
  analytics = {
    filledSlotCount: 5,
    alerts: [rockAlert] as TeamAnalytics["alerts"],
    movesCoverage: coverage(["dragon", "steel", "fairy"]) as TeamAnalytics["movesCoverage"],
    pendingMoves: 0,
  };
});

describe("mobile analysis bar", () => {
  it("sums up the analysis and names it for screen readers", () => {
    render(<MobileAnalysis />);
    expect(bar()).toHaveAccessibleName("Open analysis, 1 shared weakness, 15 of 18 types covered");
    expect(bar()).toHaveTextContent("1 to watch");
    expect(bar()).toHaveTextContent("15/18 coverage");
    expect(bar()).toHaveAttribute("aria-expanded", "false");
  });

  it("is absent on desktop and for an empty team", () => {
    setViewport(true);
    const { unmount } = render(<MobileAnalysis />);
    expect(bar()).not.toBeInTheDocument();
    unmount();
    setViewport(false);
    analytics = { ...analytics, filledSlotCount: 0 };
    render(<MobileAnalysis />);
    expect(bar()).not.toBeInTheDocument();
  });

  it("shows loading, no moves and no weakness states", () => {
    analytics = { ...analytics, pendingMoves: 2 };
    const { rerender } = render(<MobileAnalysis />);
    expect(bar()).toHaveTextContent("… coverage");
    analytics = { ...analytics, pendingMoves: 0, alerts: [], movesCoverage: coverage([], 0) as TeamAnalytics["movesCoverage"] };
    rerender(<MobileAnalysis />);
    expect(bar()).toHaveTextContent("No shared weakness");
    expect(bar()).toHaveTextContent("— coverage");
  });

  it("opens on demand with a slide-in, and has no Done button", async () => {
    const user = userEvent.setup();
    render(<MobileAnalysis />);
    expect(sheet()).not.toBeInTheDocument();
    await user.click(bar()!);
    expect(sheet()).toHaveTextContent("Analysis panels");
    expect(bar()).toHaveAttribute("aria-expanded", "true");
    expect(document.body.style.overflow).toBe("hidden");
    expect(screen.queryByRole("button", { name: "Done" })).not.toBeInTheDocument();
    const panel = screen.getByTestId("analysis-sheet");
    expect(panel).toHaveAttribute("data-phase", "enter");
    await waitFor(() => expect(panel).toHaveAttribute("data-phase", "open"));
  });

  it("closes by tapping the handle, sliding out and returning focus", async () => {
    const user = userEvent.setup();
    render(<MobileAnalysis />);
    await user.click(bar()!);
    await user.click(handle());
    expect(screen.getByTestId("analysis-sheet")).toHaveAttribute("data-phase", "closing");
    await waitForElementToBeRemoved(sheet);
    expect(document.body.style.overflow).toBe("");
    expect(bar()).toHaveFocus();
  });

  it("closes when the handle is dragged down far enough, and springs back otherwise", async () => {
    const user = userEvent.setup();
    render(<MobileAnalysis />);
    await user.click(bar()!);
    await waitFor(() => expect(screen.getByTestId("analysis-sheet")).toHaveAttribute("data-phase", "open"));
    const area = handle().parentElement!;
    drag(area, 300, 340, 2000);
    expect(screen.getByTestId("analysis-sheet")).toHaveAttribute("data-phase", "open");
    drag(area, 300, 500, 2000);
    await waitForElementToBeRemoved(sheet);
  });

  it("opens when the bar is pulled up", () => {
    render(<MobileAnalysis />);
    drag(bar()!, 800, 760);
    expect(sheet()).toBeInTheDocument();
  });

  it("closes with Escape", async () => {
    const user = userEvent.setup();
    render(<MobileAnalysis />);
    await user.click(bar()!);
    await user.keyboard("{Escape}");
    await waitForElementToBeRemoved(sheet);
  });

  it("steps aside while a text field has focus", () => {
    jest.useFakeTimers();
    render(
      <>
        <input aria-label="Search" />
        <MobileAnalysis />
      </>,
    );
    act(() => screen.getByRole("textbox", { name: "Search" }).focus());
    act(() => jest.runOnlyPendingTimers());
    expect(bar()).not.toBeInTheDocument();
    act(() => screen.getByRole("textbox", { name: "Search" }).blur());
    act(() => jest.runOnlyPendingTimers());
    expect(bar()).toBeInTheDocument();
    jest.useRealTimers();
  });
});

describe("analysis sheet state", () => {
  it("closes when the viewport reaches desktop width, leaving the desktop layout alone", () => {
    useUiStore.setState({ analysisSheetOpen: true, analyticsHidden: false, analyticsAutoCollapsedByViewport: false });
    useUiStore.getState().applyResponsiveCollapse(false);
    expect(useUiStore.getState()).toMatchObject({ analysisSheetOpen: false, analyticsHidden: false });
  });

  it("is not persisted", () => {
    useUiStore.getState().setAnalysisSheetOpen(true);
    const saved = JSON.parse(localStorage.getItem("vgc-analyzer:ui") ?? "{}");
    expect(saved.state).not.toHaveProperty("analysisSheetOpen");
  });
});
