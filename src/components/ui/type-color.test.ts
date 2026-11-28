import { typeHex } from "./type-color";

describe("type colours", () => {
  it("uses one colour per type: the icon's disc colour", () => {
    expect(typeHex("electric")).toBe("#dfbc28");
    expect(typeHex("fire")).toBe("#e4613e");
  });
});
