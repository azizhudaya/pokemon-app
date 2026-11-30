import { placePopover, type PopoverLimits } from "./place-popover";

const screen = { width: 1440, height: 900 };
const field = (left: number, top: number, width: number) => ({ left, top, bottom: top + 48, width });
const limits: PopoverLimits = { minWidth: 360, maxWidth: 420, maxHeight: 420 };

describe("placePopover", () => {
  it("keeps the field's width when no width limits are given", () => {
    expect(placePopover(field(100, 200, 900), screen, { maxHeight: 288 })).toEqual({
      side: "below",
      offsetLeft: 0,
      width: 900,
      maxHeight: 288,
    });
  });

  it("opens below the field at its width, up to 420px tall", () => {
    expect(placePopover(field(100, 200, 400), screen, limits)).toEqual({
      side: "below",
      offsetLeft: 0,
      width: 400,
      maxHeight: 420,
    });
  });

  it("keeps the width between 360 and 420px", () => {
    expect(placePopover(field(100, 200, 280), screen, limits).width).toBe(360);
    expect(placePopover(field(100, 200, 900), screen, limits).width).toBe(420);
  });

  it("flips above when there is more room there", () => {
    expect(placePopover(field(100, 700, 400), screen, limits)).toMatchObject({ side: "above", maxHeight: 420 });
  });

  it("shrinks to the room available", () => {
    expect(placePopover(field(100, 300, 400), { width: 1440, height: 700 }, limits)).toMatchObject({
      side: "below",
      maxHeight: 338,
    });
  });

  it("shifts left to stay on screen", () => {
    expect(placePopover(field(1200, 200, 200), screen, limits).offsetLeft).toBe(1440 - 8 - 360 - 1200);
  });

  it("never grows wider than a narrow window", () => {
    expect(placePopover(field(20, 200, 300), { width: 340, height: 800 }, limits)).toMatchObject({
      width: 324,
      offsetLeft: -12,
    });
  });
});
