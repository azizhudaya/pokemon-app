import { contrastRatio, textOnType, typeHex } from "./type-color";
import { POKEMON_TYPES } from "@/types/pokemon";

describe("type colours", () => {
  it("uses one colour per type: the icon's disc colour", () => {
    expect(typeHex("electric")).toBe("#dfbc28");
    expect(typeHex("fire")).toBe("#e4613e");
  });

  it("picks pill text that stays readable on every type (4.5:1)", () => {
    for (const type of POKEMON_TYPES) {
      const ratio = contrastRatio(typeHex(type), textOnType(type));
      expect({ type, ok: ratio >= 4.5 }).toEqual({ type, ok: true });
    }
  });

  it("puts dark text on light types and white on dark ones", () => {
    expect(textOnType("electric")).toBe("#1d1d1f");
    expect(textOnType("ghost")).toBe("#ffffff");
  });
});
