import { contrastWithWhite, solidTypeColor } from "./type-color";
import { POKEMON_TYPES } from "@/types/pokemon";

describe("solidTypeColor", () => {
  it("gives every type a background that carries white text (4.5:1)", () => {
    for (const type of POKEMON_TYPES) {
      expect({ type, ok: contrastWithWhite(solidTypeColor(type)) >= 4.5 }).toEqual({ type, ok: true });
    }
  });

  it("leaves already dark colours untouched", () => {
    expect(solidTypeColor("ghost")).toBe("#6f4570");
  });
});
