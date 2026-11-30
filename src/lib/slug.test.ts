import { slugify } from "./slug";

describe("slugify", () => {
  it.each([
    ["Will-O-Wisp", "will-o-wisp"],
    ["King's Rock", "kings-rock"],
    ["King’s Shield", "kings-shield"],
    ["Charizardite Y", "charizardite-y"],
    ["Never-Melt Ice", "never-melt-ice"],
    ["Mr. Mime", "mr-mime"],
    ["Farfetch’d", "farfetchd"],
    ["Charizard-Mega-Y", "charizard-mega-y"],
    ["  Flabébé  ", "flabebe"],
  ])("turns %s into the saved slug %s", (name, slug) => {
    expect(slugify(name)).toBe(slug);
  });
});
